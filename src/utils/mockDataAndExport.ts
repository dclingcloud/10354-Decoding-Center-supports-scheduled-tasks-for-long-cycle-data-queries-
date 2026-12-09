import {
  AuditLogItem,
  IpPairRecord,
  MatchDirection,
  NetworkInterfaceOption,
  QueryTask,
  QuickFilterRow,
} from '../types';

export const NETWORK_INTERFACES: NetworkInterfaceOption[] = [
  // ================= 接口 (20条) - 与图1截图顺序与命名一致 =================
  {
    id: 'if-core-01',
    name: '接口1 / DataCenter-SH',
    code: 'DataCenter-SH',
    category: 'interface',
    bandwidth: '100 Gbps',
    lineType: '数据中心主干',
    baseRpm: 380,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-core-02',
    name: '接口1 / Private_Cloud',
    code: 'Private_Cloud',
    category: 'interface',
    bandwidth: '100 Gbps',
    lineType: '私有云专线',
    baseRpm: 340,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-vprobe-03',
    name: '接口1 / vProbe',
    code: 'vProbe_01',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '虚拟探针',
    baseRpm: 220,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-cloud-04',
    name: '容器流量 / 云探针',
    code: 'Cloud_Probe',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '容器云探针',
    baseRpm: 260,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-modbus-05',
    name: '接口1 / modbus',
    code: 'modbus_01',
    category: 'interface',
    bandwidth: '10 Gbps',
    lineType: '工控协议链路',
    baseRpm: 120,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-l7-06',
    name: '接口1 / 七层',
    code: 'L7_Decode_01',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '七层应用解码',
    baseRpm: 280,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-trade-01',
    name: '接口2 / 核心交易专区_XG_40G_01',
    code: 'XG_40G_01',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '低时延交易网',
    baseRpm: 210,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-dmz-01',
    name: '接口2 / 互联网边界DMZ出口_GE_10G_03',
    code: 'GE_10G_03',
    category: 'interface',
    bandwidth: '10 Gbps',
    lineType: '互联网边界',
    baseRpm: 150,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-dc-bj-09',
    name: '接口2 / DataCenter-BJ',
    code: 'DataCenter-BJ',
    category: 'interface',
    bandwidth: '100 Gbps',
    lineType: '北京中心主干',
    baseRpm: 360,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-dc-sz-10',
    name: '接口2 / DataCenter-SZ',
    code: 'DataCenter-SZ',
    category: 'interface',
    bandwidth: '100 Gbps',
    lineType: '深圳中心主干',
    baseRpm: 310,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-k8s-ingress-11',
    name: '容器流量 / K8s-Ingress-Gateway',
    code: 'K8s_Ingress',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '容器网关',
    baseRpm: 240,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-k8s-mesh-12',
    name: '容器流量 / Istio-ServiceMesh',
    code: 'Istio_Mesh',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '服务网格',
    baseRpm: 230,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-eth-100g-13',
    name: '接口3 / 核心汇聚链路_ETH_100G_01',
    code: 'ETH_100G_01',
    category: 'interface',
    bandwidth: '100 Gbps',
    lineType: '核心汇聚',
    baseRpm: 390,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-eth-100g-14',
    name: '接口3 / 核心汇聚链路_ETH_100G_02',
    code: 'ETH_100G_02',
    category: 'interface',
    bandwidth: '100 Gbps',
    lineType: '核心汇聚',
    baseRpm: 350,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-db-zone-15',
    name: '接口3 / 数据库核心存储区_25G_01',
    code: 'DB_25G_01',
    category: 'interface',
    bandwidth: '25 Gbps',
    lineType: '数据库专线',
    baseRpm: 195,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-api-gw-16',
    name: '接口3 / 开放平台API网关_10G_02',
    code: 'API_GW_02',
    category: 'interface',
    bandwidth: '10 Gbps',
    lineType: 'API网关',
    baseRpm: 175,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-vxlan-17',
    name: '接口4 / VxLAN_Overlay_Tunnel',
    code: 'VxLAN_01',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '隧道流量',
    baseRpm: 215,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-ssl-decrypt-18',
    name: '接口4 / TLS卸载镜像口_SSL_Tap',
    code: 'SSL_Tap_01',
    category: 'interface',
    bandwidth: '10 Gbps',
    lineType: '解密镜像',
    baseRpm: 140,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-sec-01',
    name: '接口4 / 跨中心灾备专线_WAN_40G_05',
    code: 'WAN_40G_05',
    category: 'interface',
    bandwidth: '40 Gbps',
    lineType: '灾备专线',
    baseRpm: 190,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'if-mgmt-01',
    name: '接口4 / 核心带外管理网段_MGMT_10G_01',
    code: 'MGMT_10G_01',
    category: 'interface',
    bandwidth: '10 Gbps',
    lineType: '核心运维',
    baseRpm: 65,
    allowedRoles: ['admin'],
  },

  // ================= 接口分析组 (21条) =================
  {
    id: 'grp-01',
    name: '分析组 / 上海数据中心全量汇聚组 (DataCenter-SH-Group)',
    code: 'GRP_DC_SH',
    category: 'group',
    bandwidth: '200 Gbps',
    lineType: '接口分析组',
    baseRpm: 520,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-02',
    name: '分析组 / 私有云东西向流量分析组 (Private_Cloud_Group)',
    code: 'GRP_PRIV_CLOUD',
    category: 'group',
    bandwidth: '100 Gbps',
    lineType: '接口分析组',
    baseRpm: 410,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-03',
    name: '分析组 / 虚拟探针全域监测组 (vProbe_All_Group)',
    code: 'GRP_VPROBE',
    category: 'group',
    bandwidth: '80 Gbps',
    lineType: '接口分析组',
    baseRpm: 320,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-04',
    name: '分析组 / 容器云探针微服务治理组 (CloudNative_Probe)',
    code: 'GRP_K8S_PROBE',
    category: 'group',
    bandwidth: '80 Gbps',
    lineType: '接口分析组',
    baseRpm: 350,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-05',
    name: '分析组 / 工控Modbus与SCADA专网组',
    code: 'GRP_ICS_MODBUS',
    category: 'group',
    bandwidth: '20 Gbps',
    lineType: '接口分析组',
    baseRpm: 130,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-06',
    name: '分析组 / 七层应用协议全解码分析组',
    code: 'GRP_L7_DECODE',
    category: 'group',
    bandwidth: '80 Gbps',
    lineType: '接口分析组',
    baseRpm: 390,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-07',
    name: '分析组 / 核心生产主干双活链路组 (Core_A_B)',
    code: 'GRP_CORE_AB',
    category: 'group',
    bandwidth: '200 Gbps',
    lineType: '接口分析组',
    baseRpm: 610,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-08',
    name: '分析组 / 低时延证券交易核心组',
    code: 'GRP_TRADE_CORE',
    category: 'group',
    bandwidth: '80 Gbps',
    lineType: '接口分析组',
    baseRpm: 330,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-09',
    name: '分析组 / 互联网DMZ出口安全防护组',
    code: 'GRP_DMZ_SEC',
    category: 'group',
    bandwidth: '40 Gbps',
    lineType: '接口分析组',
    baseRpm: 240,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-10',
    name: '分析组 / 北京数据中心核心汇聚组 (DataCenter-BJ-Group)',
    code: 'GRP_DC_BJ',
    category: 'group',
    bandwidth: '200 Gbps',
    lineType: '接口分析组',
    baseRpm: 480,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-11',
    name: '分析组 / 深圳数据中心核心汇聚组 (DataCenter-SZ-Group)',
    code: 'GRP_DC_SZ',
    category: 'group',
    bandwidth: '200 Gbps',
    lineType: '接口分析组',
    baseRpm: 450,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-12',
    name: '分析组 / 跨中心同城灾备互联分析组',
    code: 'GRP_WAN_DR',
    category: 'group',
    bandwidth: '80 Gbps',
    lineType: '接口分析组',
    baseRpm: 290,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-13',
    name: '分析组 / 核心数据库访问审计分析组',
    code: 'GRP_DB_AUDIT',
    category: 'group',
    bandwidth: '50 Gbps',
    lineType: '接口分析组',
    baseRpm: 260,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-14',
    name: '分析组 / 外部合作商专线接入汇聚组',
    code: 'GRP_PARTNER_EXT',
    category: 'group',
    bandwidth: '40 Gbps',
    lineType: '接口分析组',
    baseRpm: 185,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-15',
    name: '分析组 / 移动终端与API网关南北向组',
    code: 'GRP_API_NORTH',
    category: 'group',
    bandwidth: '40 Gbps',
    lineType: '接口分析组',
    baseRpm: 270,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-16',
    name: '分析组 / VxLAN云网融合隧道监测组',
    code: 'GRP_VXLAN_OVERLAY',
    category: 'group',
    bandwidth: '80 Gbps',
    lineType: '接口分析组',
    baseRpm: 310,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-17',
    name: '分析组 / SSL/TLS加密载荷卸载分析组',
    code: 'GRP_SSL_TAP',
    category: 'group',
    bandwidth: '20 Gbps',
    lineType: '接口分析组',
    baseRpm: 165,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-18',
    name: '分析组 / 办公网与研发测试隔离边界组',
    code: 'GRP_OA_BOUNDARY',
    category: 'group',
    bandwidth: '20 Gbps',
    lineType: '接口分析组',
    baseRpm: 145,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-19',
    name: '分析组 / 银企直联与清算通道分析组',
    code: 'GRP_CLEAR_CHAN',
    category: 'group',
    bandwidth: '40 Gbps',
    lineType: '接口分析组',
    baseRpm: 210,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-20',
    name: '分析组 / DNS与核心基础网络服务组',
    code: 'GRP_INFRA_DNS',
    category: 'group',
    bandwidth: '20 Gbps',
    lineType: '接口分析组',
    baseRpm: 155,
    allowedRoles: ['admin', 'operator'],
  },
  {
    id: 'grp-21',
    name: '分析组 / 带外运维与堡垒机审计分析组',
    code: 'GRP_OOB_MGMT',
    category: 'group',
    bandwidth: '10 Gbps',
    lineType: '接口分析组',
    baseRpm: 80,
    allowedRoles: ['admin', 'operator'],
  },
];

// Generates a realistic sample of 52 raw IP items that deduplicate & expand to 49 unique IPs (matching PRD 15.1 wireframe)
export const PRESET_BATCH_IP_49_VALID = [
  '10.24.16.10, 10.24.16.11, 10.24.16.12, 10.24.16.10', // 1 duplicate
  '10.24.18.0/29', // 8 IPs (10.24.18.0 ~ 10.24.18.7)
  '172.16.88.101-172.16.88.120', // 20 IPs
  '192.168.50.11; 192.168.50.12; 192.168.50.13; 192.168.50.14; 192.168.50.15',
  '192.168.50.16, 192.168.50.17, 192.168.50.18, 192.168.50.19, 192.168.50.20',
  '10.108.4.21 10.108.4.22 10.108.4.23 10.108.4.24 10.108.4.25',
  '10.108.4.26, 10.108.4.27, 10.108.4.28, 10.24.16.11, 172.16.88.105', // 2 more duplicates -> 49 unique IPs!
].join('\n');

export const PRESET_BATCH_IP_WITH_INVALID = [
  '10.24.16.10, 10.24.16.11',
  '192.168.300.99', // invalid octet > 255
  '172.16.88.10-172.16.88.15',
  '10.20.30.0/35', // invalid CIDR mask > 32
  '172.16.90.50-172.16.90.20', // invalid range end < start
].join('\n');

export const PRESET_BATCH_IP_OVER_100 = [
  '10.24.16.1-10.24.16.65', // 65 IPs
  '172.16.88.1-172.16.88.55', // 55 IPs -> total 120 IPs (> 100 limit)
].join('\n');

export function generateSampleIpPairRecords(
  interfaceName: string,
  frozenStartTime: string,
  batchIps: string[],
  matchDirection: MatchDirection,
  filterRows: QuickFilterRow[],
  activeFilterCount: number,
  count = 20
): IpPairRecord[] {
  const records: IpPairRecord[] = [];
  const baseDateMs = Date.parse(frozenStartTime.replace(' ', 'T')) || Date.parse('2026-11-29T21:40:00');
  const protocols = ['TCP', 'UDP', 'TCP', 'TCP', 'ICMP'];
  const samplePoolIps =
    batchIps.length > 0
      ? batchIps
      : ['10.24.16.10', '172.16.88.102', '192.168.50.15', '10.108.4.22'];

  const peerIps = [
    '202.108.22.5',
    '10.250.12.88',
    '172.28.4.19',
    '192.168.200.41',
    '10.16.99.204',
    '114.114.114.114',
  ];

  const hasBatch = batchIps.length > 0;
  const hasFilter = activeFilterCount > 0;

  for (let i = 0; i < count; i++) {
    // Ascending minute buckets [HH:MM:00, HH:MM+1:00)
    const bucketDate = new Date(baseDateMs + i * 17 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const timeBucket = `${bucketDate.getFullYear()}-${pad(bucketDate.getMonth() + 1)}-${pad(
      bucketDate.getDate()
    )} ${pad(bucketDate.getHours())}:${pad(bucketDate.getMinutes())}:00`;

    const matchedIp = samplePoolIps[i % samplePoolIps.length];
    const peerIp = peerIps[i % peerIps.length];

    let isSrcMatch = true;
    if (matchDirection === 'src') isSrcMatch = true;
    else if (matchDirection === 'dst') isSrcMatch = false;
    else isSrcMatch = i % 2 === 0;

    let matchSource: IpPairRecord['matchSource'] = '批量IP命中';
    if (hasBatch && hasFilter) {
      if (i % 3 === 0) matchSource = '共同命中(已去重)';
      else if (i % 3 === 1) matchSource = '批量IP命中';
      else matchSource = '过滤条件命中';
    } else if (!hasBatch && hasFilter) {
      matchSource = '过滤条件命中';
    }

    const firstActiveRow = filterRows.find(
      (r) => r.srcIp || r.srcPort || r.dstIp || r.dstPort || r.protocol !== '全部'
    );

    const proto =
      firstActiveRow && firstActiveRow.protocol !== '全部' && matchSource !== '批量IP命中'
        ? firstActiveRow.protocol
        : protocols[i % protocols.length];

    const dstPort =
      firstActiveRow && firstActiveRow.dstPort && !isNaN(Number(firstActiveRow.dstPort)) && matchSource !== '批量IP命中'
        ? Number(firstActiveRow.dstPort)
        : [443, 80, 8080, 22, 3306, 9200, 6379][i % 7];

    const srcPort = 32000 + ((i * 1373) % 28000);
    const packets = 12 + ((i * 89) % 1450);
    const bytes = packets * (128 + ((i * 53) % 1200));

    records.push({
      timeBucket,
      interfaceName,
      srcIp: isSrcMatch ? matchedIp : peerIp,
      srcPort,
      dstIp: isSrcMatch ? peerIp : matchedIp,
      dstPort,
      protocol: proto,
      packets,
      bytes,
      matchSource,
    });
  }

  return records;
}

export function exportTaskResultToExcelFile(task: QueryTask): void {
  const isTruncated = task.status === 'completed_truncated';
  const safeRange = `${task.frozenStartTime.replace(/[:\s-]/g, '')}_${task.frozenEndTime.replace(
    /[:\s-]/g,
    ''
  )}`;
  const prefix = isTruncated ? '[结果截断]_' : '';
  const fileName = `${prefix}NGPM_长周期IP对明细_${task.id}_${safeRange}.csv`;

  const lines: string[] = [];

  if (isTruncated) {
    lines.push(
      '"【系统截断提示】结果已达 100 万行上限，仅返回前 100 万行，请缩小时间范围或收紧查询条件后重查","","","","","","",""'
    );
  }

  lines.push(
    [
      '时间(GMT+8分钟桶)',
      '接口/链路',
      '源IP',
      '源端口',
      '目的IP',
      '目的端口',
      '协议',
      '包数(Packets)',
      '字节数(Bytes)',
      '查询命中方式',
    ].join(',')
  );

  const records =
    task.sampleRecords.length > 0
      ? task.sampleRecords
      : generateSampleIpPairRecords(
          task.interfaceName,
          task.frozenStartTime,
          task.batchIps,
          task.matchDirection,
          task.filterRows,
          task.activeFilterCount,
          50
        );

  records.forEach((r) => {
    lines.push(
      [
        `"${r.timeBucket}"`,
        `"${r.interfaceName}"`,
        `"${r.srcIp}"`,
        r.srcPort,
        `"${r.dstIp}"`,
        r.dstPort,
        `"${r.protocol}"`,
        r.packets,
        r.bytes,
        `"${r.matchSource}"`,
      ].join(',')
    );
  });

  // Add UTF-8 BOM so Excel 2016+ / WPS opens Chinese headers cleanly without garbled text
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const INITIAL_TASKS: QueryTask[] = [
  {
    id: 'T20261206-009',
    creator: 'operator',
    creatorName: 'admin',
    interfaceId: 'if-core-01',
    interfaceName: '核心汇聚链路_ETH_100G_01 (生产主干A)',
    timePreset: '7d',
    timePresetLabel: '最近7天',
    frozenStartTime: '2026-11-29 21:35',
    frozenEndTime: '2026-12-06 21:35',
    spanHours: 168,
    totalShards: 7,
    completedShards: 4,
    currentShardDate: '2026-12-03',
    batchIps: ['10.24.16.10', '10.24.16.11', '10.24.16.12', '172.16.88.101', '192.168.50.11'],
    batchIpRawInput: PRESET_BATCH_IP_49_VALID,
    matchDirection: 'both',
    filterMode: 'quick',
    filterRows: [],
    activeFilterCount: 0,
    submitTime: '2026-12-06 21:35:12',
    status: 'running',
    progress: 57,
    ttlRemainingDays: 7,
    sampleRecords: [],
    simOutcome: 'normal',
  },
  {
    id: 'T20261206-008',
    creator: 'operator',
    creatorName: 'admin',
    interfaceId: 'if-trade-01',
    interfaceName: '交易专区接入接口_XG_40G_01 (低时延交易网)',
    timePreset: '7d',
    timePresetLabel: '最近7天',
    frozenStartTime: '2026-11-29 20:10',
    frozenEndTime: '2026-12-06 20:10',
    spanHours: 168,
    totalShards: 7,
    completedShards: 7,
    batchIps: ['10.24.16.10', '10.24.16.11', '172.16.88.102', '192.168.50.15'],
    batchIpRawInput: '10.24.16.10, 10.24.16.11, 172.16.88.102, 192.168.50.15',
    matchDirection: 'both',
    filterMode: 'quick',
    filterRows: [],
    activeFilterCount: 0,
    submitTime: '2026-12-06 20:10:05',
    finishTime: '2026-12-06 20:14:28',
    durationSec: 263,
    status: 'completed',
    progress: 100,
    resultRows: 324580,
    fileSize: '24.8 MB',
    ttlRemainingDays: 7,
    sampleRecords: [],
    simOutcome: 'normal',
  },
  {
    id: 'T20261206-007',
    creator: 'operator',
    creatorName: 'admin',
    interfaceId: 'if-core-02',
    interfaceName: '核心汇聚链路_ETH_100G_02 (生产主干B)',
    timePreset: '30d',
    timePresetLabel: '最近30天',
    frozenStartTime: '2026-11-06 18:00',
    frozenEndTime: '2026-12-06 18:00',
    spanHours: 720,
    totalShards: 30,
    completedShards: 30,
    batchIps: [],
    batchIpRawInput: '',
    matchDirection: 'both',
    filterMode: 'quick',
    filterRows: [
      {
        id: 'r-init-2',
        srcIp: '10.24.18.0/29',
        srcPort: '',
        dstIp: '',
        dstPort: '80,443,8080',
        protocol: 'TCP',
      },
    ],
    activeFilterCount: 1,
    submitTime: '2026-12-06 18:00:44',
    finishTime: '2026-12-06 18:19:12',
    durationSec: 1108,
    status: 'completed_truncated',
    progress: 100,
    resultRows: 1000000,
    fileSize: '76.4 MB',
    ttlRemainingDays: 6,
    sampleRecords: [],
    simOutcome: 'truncated',
  },
  {
    id: 'T20261206-006',
    creator: 'operator',
    creatorName: 'admin',
    interfaceId: 'if-dmz-01',
    interfaceName: '互联网边界DMZ出口_GE_10G_03 (外联防护区)',
    timePreset: '24h',
    timePresetLabel: '最近24小时',
    frozenStartTime: '2026-12-05 16:30',
    frozenEndTime: '2026-12-06 16:30',
    spanHours: 24,
    totalShards: 1,
    completedShards: 0,
    currentShardDate: '2026-12-06',
    batchIps: ['172.16.88.101', '172.16.88.102'],
    batchIpRawInput: '172.16.88.101, 172.16.88.102',
    matchDirection: 'src',
    filterMode: 'quick',
    filterRows: [],
    activeFilterCount: 0,
    submitTime: '2026-12-06 16:30:19',
    finishTime: '2026-12-06 16:32:04',
    durationSec: 105,
    status: 'failed',
    progress: 40,
    ttlRemainingDays: 7,
    failureReason: '查询超时（CK 只读副本分片 #1 响应超阈值，已自动重试 1 次仍超时），请缩小时间范围或稍后重试',
    autoRetried: true,
    sampleRecords: [],
    simOutcome: 'timeout_fail',
  },
  {
    id: 'T20261205-004',
    creator: 'admin',
    creatorName: 'sec_analyst_02 (管理员可见)',
    interfaceId: 'if-sec-01',
    interfaceName: '跨中心灾备专线_WAN_40G_05 (同城双活链路)',
    timePreset: '6h',
    timePresetLabel: '最近6小时',
    frozenStartTime: '2026-12-05 09:00',
    frozenEndTime: '2026-12-05 15:00',
    spanHours: 6,
    totalShards: 1,
    completedShards: 1,
    batchIps: [],
    batchIpRawInput: '',
    matchDirection: 'both',
    filterMode: 'quick',
    filterRows: [
      {
        id: 'r-init-3',
        srcIp: '10.254.254.99',
        srcPort: '55123',
        dstIp: '',
        dstPort: '9999',
        protocol: 'UDP',
      },
    ],
    activeFilterCount: 1,
    submitTime: '2026-12-05 15:00:30',
    finishTime: '2026-12-05 15:01:12',
    durationSec: 42,
    status: 'completed_empty',
    progress: 100,
    resultRows: 0,
    fileSize: '—',
    ttlRemainingDays: 6,
    sampleRecords: [],
    simOutcome: 'empty',
  },
  {
    id: 'T20261128-001',
    creator: 'operator',
    creatorName: 'admin',
    interfaceId: 'if-core-01',
    interfaceName: '核心汇聚链路_ETH_100G_01 (生产主干A)',
    timePreset: '7d',
    timePresetLabel: '最近7天',
    frozenStartTime: '2026-11-21 10:00',
    frozenEndTime: '2026-11-28 10:00',
    spanHours: 168,
    totalShards: 7,
    completedShards: 7,
    batchIps: ['10.24.16.10', '10.24.16.11'],
    batchIpRawInput: '10.24.16.10, 10.24.16.11',
    matchDirection: 'dst',
    filterMode: 'quick',
    filterRows: [],
    activeFilterCount: 0,
    submitTime: '2026-11-28 10:00:11',
    finishTime: '2026-11-28 10:04:50',
    durationSec: 279,
    status: 'expired',
    progress: 100,
    resultRows: 142900,
    fileSize: '11.2 MB',
    ttlRemainingDays: 0,
    sampleRecords: [],
    simOutcome: 'normal',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: 'log-1',
    time: '2026-12-06 21:35:12',
    user: 'admin',
    event: 'query_submit',
    taskId: 'T20261206-009',
    detail: '接口=ETH_100G_01, 跨度=7天(固化:11-29 21:35~12-06 21:35), IP个数=49, 匹配方向=源或目的, 过滤条件数=1 (OR关系)',
  },
  {
    id: 'log-2',
    time: '2026-12-06 20:14:28',
    user: 'admin',
    event: 'query_finish',
    taskId: 'T20261206-008',
    detail: '分片=7/7完成, 结果行数=324,580行, 耗时=263s, 文件大小=24.8MB',
  },
  {
    id: 'log-3',
    time: '2026-12-06 18:19:12',
    user: 'admin',
    event: 'query_finish',
    taskId: 'T20261206-007',
    detail: '触发 LIMIT 1,000,001 保护截断，输出前 1,000,000 行，文件大小=76.4MB',
  },
  {
    id: 'log-4',
    time: '2026-12-06 16:32:04',
    user: 'admin',
    event: 'query_fail',
    taskId: 'T20261206-006',
    detail: 'CK只读副本查询超时，自动重试1次后仍超时失败',
  },
];
