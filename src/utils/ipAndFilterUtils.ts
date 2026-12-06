import {
  BatchIpParseResult,
  FilterRowValidationError,
  ParsedIpToken,
  QuickFilterRow,
  TimePreset,
} from '../types';

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isValidIpv4(ip: string): boolean {
  const match = ip.trim().match(IPV4_REGEX);
  if (!match) return false;
  for (let i = 1; i <= 4; i++) {
    const num = Number(match[i]);
    if (isNaN(num) || num < 0 || num > 255) return false;
  }
  return true;
}

export function ipToLong(ip: string): number {
  const parts = ip.trim().split('.').map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

export function longToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

export function parseSingleIpToken(rawToken: string, index: number): ParsedIpToken {
  const token = rawToken.trim();

  // 1. Check CIDR format: e.g. 192.168.1.0/29
  if (token.includes('/')) {
    const parts = token.split('/');
    if (parts.length !== 2) {
      return {
        raw: token,
        index,
        valid: false,
        expandedIps: [],
        expandedCount: 0,
        errorMsg: `第 ${index} 项 "${token}" CIDR 格式不正确（示例：10.20.30.0/29）`,
      };
    }
    const [baseIp, maskStr] = parts;
    const mask = Number(maskStr);
    if (!isValidIpv4(baseIp) || !Number.isInteger(mask) || mask < 0 || mask > 32) {
      return {
        raw: token,
        index,
        valid: false,
        expandedIps: [],
        expandedCount: 0,
        errorMsg: `第 ${index} 项 "${token}" CIDR 掩码或 IP 不合法（掩码须为 0~32）`,
      };
    }
    const count = Math.pow(2, 32 - mask);
    const expandedIps: string[] = [];
    // Only materialize up to 256 IPs in memory to avoid freeze on /16
    const maxExpand = Math.min(count, 256);
    const maskBits = mask === 0 ? 0 : (~0 << (32 - mask)) >>> 0;
    const startLong = (ipToLong(baseIp) & maskBits) >>> 0;
    for (let i = 0; i < maxExpand; i++) {
      expandedIps.push(longToIp((startLong + i) >>> 0));
    }
    return {
      raw: token,
      index,
      valid: true,
      type: 'cidr',
      expandedIps,
      expandedCount: count,
    };
  }

  // 2. Check IP Range format: e.g. 192.168.1.10-192.168.1.20 or 192.168.1.10-20
  if (token.includes('-')) {
    const parts = token.split('-').map((s) => s.trim());
    if (parts.length !== 2 || !isValidIpv4(parts[0])) {
      return {
        raw: token,
        index,
        valid: false,
        expandedIps: [],
        expandedCount: 0,
        errorMsg: `第 ${index} 项 "${token}" IP 段格式不正确（示例：192.168.1.10-192.168.1.25）`,
      };
    }
    const startIp = parts[0];
    let endIp = parts[1];
    if (/^\d{1,3}$/.test(endIp)) {
      const lastOctet = Number(endIp);
      if (lastOctet < 0 || lastOctet > 255) {
        return {
          raw: token,
          index,
          valid: false,
          expandedIps: [],
          expandedCount: 0,
          errorMsg: `第 ${index} 项 "${token}" IP 段结束位超出 0~255`,
        };
      }
      const prefix = startIp.split('.').slice(0, 3).join('.');
      endIp = `${prefix}.${lastOctet}`;
    }
    if (!isValidIpv4(endIp)) {
      return {
        raw: token,
        index,
        valid: false,
        expandedIps: [],
        expandedCount: 0,
        errorMsg: `第 ${index} 项 "${token}" 结束 IP 格式不正确`,
      };
    }
    const startLong = ipToLong(startIp);
    const endLong = ipToLong(endIp);
    if (endLong < startLong) {
      return {
        raw: token,
        index,
        valid: false,
        expandedIps: [],
        expandedCount: 0,
        errorMsg: `第 ${index} 项 "${token}" 结束 IP 不能小于起始 IP`,
      };
    }
    const count = endLong - startLong + 1;
    const expandedIps: string[] = [];
    const maxExpand = Math.min(count, 256);
    for (let i = 0; i < maxExpand; i++) {
      expandedIps.push(longToIp((startLong + i) >>> 0));
    }
    return {
      raw: token,
      index,
      valid: true,
      type: 'range',
      expandedIps,
      expandedCount: count,
    };
  }

  // 3. Single IPv4
  if (isValidIpv4(token)) {
    return {
      raw: token,
      index,
      valid: true,
      type: 'single',
      expandedIps: [token],
      expandedCount: 1,
    };
  }

  return {
    raw: token,
    index,
    valid: false,
    expandedIps: [],
    expandedCount: 0,
    errorMsg: `第 ${index} 项 "${token}" IP 格式不正确`,
  };
}

export function parseBatchIpInput(rawText: string, limit = 100): BatchIpParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      tokens: [],
      validUniqueIps: [],
      totalExpandedUniqueCount: 0,
      duplicateCount: 0,
      invalidTokens: [],
      isOverLimit: false,
    };
  }

  const rawList = trimmed
    .split(/[\n,，;；\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const tokens: ParsedIpToken[] = [];
  const invalidTokens: ParsedIpToken[] = [];
  const uniqueSet = new Set<string>();
  let totalRawValidExpanded = 0;
  let extraUnmaterializedCount = 0;

  rawList.forEach((item, idx) => {
    const parsed = parseSingleIpToken(item, idx + 1);
    tokens.push(parsed);
    if (!parsed.valid) {
      invalidTokens.push(parsed);
    } else {
      totalRawValidExpanded += parsed.expandedCount;
      parsed.expandedIps.forEach((ip) => uniqueSet.add(ip));
      if (parsed.expandedCount > parsed.expandedIps.length) {
        extraUnmaterializedCount += parsed.expandedCount - parsed.expandedIps.length;
      }
    }
  });

  const totalExpandedUniqueCount = uniqueSet.size + extraUnmaterializedCount;
  const duplicateCount = Math.max(0, totalRawValidExpanded - totalExpandedUniqueCount);

  return {
    tokens,
    validUniqueIps: Array.from(uniqueSet),
    totalExpandedUniqueCount,
    duplicateCount,
    invalidTokens,
    isOverLimit: totalExpandedUniqueCount > limit,
  };
}

export function isQuickFilterRowEmpty(row: QuickFilterRow): boolean {
  return (
    !row.srcIp.trim() &&
    !row.srcPort.trim() &&
    !row.dstIp.trim() &&
    !row.dstPort.trim() &&
    row.protocol === '全部'
  );
}

export function validatePortExpression(portExpr: string): { valid: boolean; message?: string } {
  const trimmed = portExpr.trim();
  if (!trimmed) return { valid: true };

  const segments = trimmed
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const seg of segments) {
    if (seg.includes('-')) {
      const parts = seg.split('-').map((s) => s.trim());
      if (parts.length !== 2) {
        return { valid: false, message: `端口段 "${seg}" 格式错误，示例：80-90` };
      }
      const start = Number(parts[0]);
      const end = Number(parts[1]);
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        start > 65535 ||
        end < 1 ||
        end > 65535 ||
        end < start
      ) {
        return {
          valid: false,
          message: `端口段 "${seg}" 超出 1~65535 范围或起始大于结束`,
        };
      }
    } else {
      const port = Number(seg);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        return {
          valid: false,
          message: `端口 "${seg}" 无效，须为 1~65535 之间的整数`,
        };
      }
    }
  }
  return { valid: true };
}

export function validateIpFilterExpression(ipExpr: string): { valid: boolean; message?: string } {
  const trimmed = ipExpr.trim();
  if (!trimmed) return { valid: true };

  const segments = trimmed
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (let i = 0; i < segments.length; i++) {
    const parsed = parseSingleIpToken(segments[i], i + 1);
    if (!parsed.valid) {
      return {
        valid: false,
        message: `IP 表达式 "${segments[i]}" 格式错误，支持单IP、CIDR、IP段或逗号/空格分隔`,
      };
    }
  }
  return { valid: true };
}

export function validateQuickFilterRows(rows: QuickFilterRow[]): FilterRowValidationError[] {
  const errors: FilterRowValidationError[] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 1;
    const srcIpCheck = validateIpFilterExpression(row.srcIp);
    if (!srcIpCheck.valid) {
      errors.push({
        rowId: row.id,
        rowIndex: rowNum,
        field: 'srcIp',
        fieldLabel: '源IP',
        message: `第 ${rowNum} 行 [源IP]：${srcIpCheck.message}`,
      });
    }

    const srcPortCheck = validatePortExpression(row.srcPort);
    if (!srcPortCheck.valid) {
      errors.push({
        rowId: row.id,
        rowIndex: rowNum,
        field: 'srcPort',
        fieldLabel: '源端口',
        message: `第 ${rowNum} 行 [源端口]：${srcPortCheck.message}`,
      });
    }

    const dstIpCheck = validateIpFilterExpression(row.dstIp);
    if (!dstIpCheck.valid) {
      errors.push({
        rowId: row.id,
        rowIndex: rowNum,
        field: 'dstIp',
        fieldLabel: '目的IP',
        message: `第 ${rowNum} 行 [目的IP]：${dstIpCheck.message}`,
      });
    }

    const dstPortCheck = validatePortExpression(row.dstPort);
    if (!dstPortCheck.valid) {
      errors.push({
        rowId: row.id,
        rowIndex: rowNum,
        field: 'dstPort',
        fieldLabel: '目的端口',
        message: `第 ${rowNum} 行 [目的端口]：${dstPortCheck.message}`,
      });
    }
  });

  return errors;
}

export function formatDateTimeGmt8(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function computeAbsoluteTimeWindow(
  preset: TimePreset,
  customStart: string,
  customEnd: string,
  referenceNow?: Date
): {
  startTime: string;
  endTime: string;
  spanHours: number;
  spanDays: number;
  shardsCount: number;
  label: string;
  error?: string;
} {
  const now = referenceNow || new Date('2026-12-06T21:40:00');

  if (preset !== 'custom') {
    const hoursMap: Record<Exclude<TimePreset, 'custom'>, { hours: number; label: string }> = {
      '6h': { hours: 6, label: '最近6小时' },
      '24h': { hours: 24, label: '最近24小时' },
      '7d': { hours: 24 * 7, label: '最近7天' },
      '30d': { hours: 24 * 30, label: '最近30天' },
    };
    const { hours, label } = hoursMap[preset];
    const start = new Date(now.getTime() - hours * 3600 * 1000);
    const shardsCount = Math.max(1, Math.ceil(hours / 24));
    return {
      startTime: formatDateTimeGmt8(start),
      endTime: formatDateTimeGmt8(now),
      spanHours: hours,
      spanDays: Number((hours / 24).toFixed(1)),
      shardsCount,
      label,
    };
  }

  // Custom range validation
  const startMs = Date.parse(customStart.replace(' ', 'T'));
  const endMs = Date.parse(customEnd.replace(' ', 'T'));
  if (isNaN(startMs) || isNaN(endMs)) {
    return {
      startTime: customStart,
      endTime: customEnd,
      spanHours: 0,
      spanDays: 0,
      shardsCount: 1,
      label: '自定义时间',
      error: '请输入有效的自定义起止日期时间（格式 YYYY-MM-DD HH:mm）',
    };
  }
  if (endMs <= startMs) {
    return {
      startTime: customStart,
      endTime: customEnd,
      spanHours: 0,
      spanDays: 0,
      shardsCount: 1,
      label: '自定义时间',
      error: '结束时间必须晚于开始时间',
    };
  }
  const diffHours = (endMs - startMs) / (3600 * 1000);
  const diffDays = diffHours / 24;
  if (diffDays > 30) {
    return {
      startTime: customStart,
      endTime: customEnd,
      spanHours: Math.round(diffHours),
      spanDays: Number(diffDays.toFixed(1)),
      shardsCount: Math.ceil(diffDays),
      label: '自定义时间',
      error: `当前自定义时间跨度为 ${diffDays.toFixed(1)} 天，超过单次任务最大可选跨度上限（30 天），请缩短时间范围`,
    };
  }

  return {
    startTime: customStart,
    endTime: customEnd,
    spanHours: Math.max(1, Math.round(diffHours)),
    spanDays: Number(diffDays.toFixed(1)),
    shardsCount: Math.max(1, Math.ceil(diffDays)),
    label: `自定义 (${diffDays >= 1 ? `${diffDays.toFixed(1)}天` : `${Math.round(diffHours)}小时`})`,
  };
}
