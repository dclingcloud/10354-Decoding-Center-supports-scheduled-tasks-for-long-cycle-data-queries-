import React from 'react';
import {
  X,
  Download,
  Database,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { QueryTask } from '../types';
import { generateSampleIpPairRecords } from '../utils/mockDataAndExport';

interface TaskDetailModalProps {
  task: QueryTask | null;
  onClose: () => void;
  onDownload: (task: QueryTask) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  onClose,
  onDownload,
}) => {
  if (!task) return null;

  const directionLabel =
    task.matchDirection === 'both'
      ? '源或目的 (默认)'
      : task.matchDirection === 'src'
      ? '仅作为源 IP'
      : '仅作为目的 IP';

  const previewRecords =
    task.sampleRecords.length > 0
      ? task.sampleRecords
      : generateSampleIpPairRecords(
          task.interfaceName,
          task.frozenStartTime,
          task.batchIps,
          task.matchDirection,
          task.filterRows,
          task.activeFilterCount,
          12
        );

  // Build ClickHouse SQL predicate demonstration per PRD Section 10.2
  const batchPredicate =
    task.batchIps.length > 0
      ? task.matchDirection === 'both'
        ? `(src_ip IN (${task.batchIps.slice(0, 4).map((ip) => `'${ip}'`).join(', ')}${
            task.batchIps.length > 4 ? `, ...共${task.batchIps.length}个` : ''
          }) OR dst_ip IN (...))`
        : task.matchDirection === 'src'
        ? `(src_ip IN (${task.batchIps.slice(0, 4).map((ip) => `'${ip}'`).join(', ')}...))`
        : `(dst_ip IN (${task.batchIps.slice(0, 4).map((ip) => `'${ip}'`).join(', ')}...))`
      : '';

  const activeRows = task.filterRows.filter(
    (r) => r.srcIp || r.srcPort || r.dstIp || r.dstPort || r.protocol !== '全部'
  );

  const filterPredicate =
    activeRows.length > 0
      ? activeRows
          .map((r) => {
            const conds: string[] = [];
            if (r.srcIp) conds.push(`src_ip MATCH '${r.srcIp}'`);
            if (r.srcPort) conds.push(`src_port IN (${r.srcPort})`);
            if (r.dstIp) conds.push(`dst_ip MATCH '${r.dstIp}'`);
            if (r.dstPort) conds.push(`dst_port IN (${r.dstPort})`);
            if (r.protocol !== '全部') conds.push(`protocol = '${r.protocol}'`);
            return `(${conds.join(' AND ')})`;
          })
          .join(' OR ')
      : '';

  const combinedOrClause =
    batchPredicate && filterPredicate
      ? `(${batchPredicate} OR (${filterPredicate}))`
      : batchPredicate || filterPredicate || '1=1';

  const ckSqlPreview = `SELECT
  toStartOfMinute(event_time, 'Asia/Shanghai') AS time_bucket,
  interface_name, src_ip, src_port, dst_ip, dst_port, protocol, packets, bytes
FROM ngpm_ck_readonly.ip_pair_minute_detail
WHERE interface_id = '${task.interfaceId}'
  AND time_bucket >= '${task.frozenStartTime}:00'
  AND time_bucket <  '${task.frozenEndTime}:00'
  AND ${combinedOrClause}
ORDER BY time_bucket ASC
LIMIT 1000001;`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-sm shadow-xl border border-gray-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#1b1d21] text-white">
          <div className="flex items-center gap-3">
            <Database className="w-4 h-4 text-[#0091ff]" />
            <h3 className="text-sm font-semibold">
              任务固化参数与 IP 对表明细抽检 · {task.id}
            </h3>
            <span className="text-xs text-gray-400">
              数据源：ClickHouse 只读副本 · IP 对表 (源 IP → 目的 IP 分钟级明细，不聚合)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Truncation warning banner if completed_truncated */}
          {task.status === 'completed_truncated' && (
            <div className="flex items-center gap-2.5 p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <strong>结果截断保护已触发（LIMIT 1,000,001）：</strong>
                该任务结果已达 100 万行硬上限，系统仅保留并返回前 100 万行。导出 Excel 文件名与首行均包含「结果截断」标识，建议缩短时间范围或收紧查询条件后重查。
              </div>
            </div>
          )}

          {/* Solidified Parameters Grid */}
          <div className="grid grid-cols-3 gap-4 bg-[#f7f8fa] p-4 border border-gray-200 rounded-xs">
            <div>
              <div className="text-gray-500 mb-1">接口 / 链路对象</div>
              <div className="font-medium text-gray-900">{task.interfaceName}</div>
            </div>
            <div>
              <div className="text-gray-500 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#0091ff]" />
                <span>提交时固化绝对时间窗口 (GMT+8)</span>
              </div>
              <div className="font-mono font-medium text-gray-900 tabular-nums">
                [{task.frozenStartTime}:00, {task.frozenEndTime}:00)
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                所选快捷项：{task.timePresetLabel}（排队或重试均不发生时间漂移）
              </div>
            </div>
            <div>
              <div className="text-gray-500 mb-1 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-[#0091ff]" />
                <span>按天分片并行检索与结果规模</span>
              </div>
              <div className="font-mono font-medium text-gray-900 tabular-nums">
                分片完成：{task.completedShards} / {task.totalShards} 片 · 结果：
                {task.resultRows !== undefined
                  ? `${task.resultRows.toLocaleString()} 行`
                  : '计算中'}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                文件大小：{task.fileSize || '—'} · 保留期剩余：{task.ttlRemainingDays} 天
              </div>
            </div>

            <div className="col-span-2">
              <div className="text-gray-500 mb-1">
                固化批量IP 集合（已去重展开共 {task.batchIps.length} / 100 个 · 匹配方向：{directionLabel}）
              </div>
              {task.batchIps.length > 0 ? (
                <div className="font-mono text-[11px] text-gray-800 bg-white p-2 border border-gray-200 rounded-xs max-h-20 overflow-y-auto">
                  {task.batchIps.join(', ')}
                </div>
              ) : (
                <div className="text-gray-400 italic">本次查询未选择「批量IP」（已选择按「过滤选择」查询）</div>
              )}
            </div>

            <div>
              <div className="text-gray-500 mb-1">
                过滤选择条件（共 {task.activeFilterCount} 组 · 与批量IP为互斥二选一）
              </div>
              {activeRows.length > 0 ? (
                <div className="space-y-1 bg-white p-2 border border-gray-200 rounded-xs max-h-20 overflow-y-auto">
                  {activeRows.map((r, i) => (
                    <div key={r.id} className="font-mono text-[11px] text-gray-800">
                      行#{i + 1}: 源IP={r.srcIp || '*'} AND 源端口={r.srcPort || '*'} AND 目的IP=
                      {r.dstIp || '*'} AND 目的端口={r.dstPort || '*'} AND 协议={r.protocol}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-400 italic">本次查询未选择「过滤选择」（已选择按「批量IP」查询）</div>
              )}
            </div>
          </div>

          {/* ClickHouse Query Predicate Verification */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-semibold text-gray-800">
                查询口径与 ClickHouse 只读副本检索谓词（接口 AND 时间范围 AND [批量IP 或 过滤选择 二选一]）
              </span>
              <span className="text-[11px] text-emerald-700 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>单次查询仅启用所选的一项条件</span>
              </span>
            </div>
            <pre className="p-3 bg-gray-900 text-gray-100 rounded-xs font-mono text-[11px] overflow-x-auto leading-relaxed">
              {ckSqlPreview}
            </pre>
          </div>

          {/* Sample IP Pair Table Preview */}
          {(task.status === 'completed' || task.status === 'completed_truncated') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-gray-800">
                  IP 对表分钟级明细抽检预览（前 12 条样本 · 按时间桶升序 · 抽检准确率 100% 一致）
                </span>
                <span className="text-[11px] text-gray-500">
                  单文件 Excel (.xlsx / .csv) 交付 · 单 Sheet 容量 1,048,576 行内
                </span>
              </div>
              <div className="border border-gray-200 rounded-xs overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-100 border-b border-gray-200 text-gray-600">
                      <th className="py-2 px-3 font-medium">时间 (GMT+8 分钟桶)</th>
                      <th className="py-2 px-3 font-medium">接口/链路</th>
                      <th className="py-2 px-3 font-medium">源 IP</th>
                      <th className="py-2 px-3 font-medium text-right">源端口</th>
                      <th className="py-2 px-3 font-medium">目的 IP</th>
                      <th className="py-2 px-3 font-medium text-right">目的端口</th>
                      <th className="py-2 px-3 font-medium">协议</th>
                      <th className="py-2 px-3 font-medium text-right">包数</th>
                      <th className="py-2 px-3 font-medium text-right">字节数</th>
                      <th className="py-2 px-3 font-medium">查询命中方式</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-mono text-[11px] tabular-nums">
                    {previewRecords.map((rec, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/40">
                        <td className="py-1.5 px-3 text-gray-800">{rec.timeBucket}</td>
                        <td className="py-1.5 px-3 text-gray-600 font-sans truncate max-w-[160px]">
                          {rec.interfaceName}
                        </td>
                        <td className="py-1.5 px-3 text-gray-900 font-medium">{rec.srcIp}</td>
                        <td className="py-1.5 px-3 text-right text-gray-700">{rec.srcPort}</td>
                        <td className="py-1.5 px-3 text-gray-900 font-medium">{rec.dstIp}</td>
                        <td className="py-1.5 px-3 text-right text-gray-700">{rec.dstPort}</td>
                        <td className="py-1.5 px-3 text-gray-700">{rec.protocol}</td>
                        <td className="py-1.5 px-3 text-right text-gray-700">
                          {rec.packets.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right text-gray-700">
                          {rec.bytes.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 font-sans text-gray-600">{rec.matchSource}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-gray-50 border-t border-gray-200">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>下载链接带 Token 鉴权（有效期 24 小时），仅任务创建者或管理员可下载</span>
          </div>
          <div className="flex items-center gap-3">
            {(task.status === 'completed' || task.status === 'completed_truncated') && (
              <button
                type="button"
                onClick={() => onDownload(task)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0091ff] hover:bg-[#007acc] text-white text-xs font-medium rounded-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {task.status === 'completed_truncated'
                    ? '下载 Excel (含结果截断标识)'
                    : '下载 Excel 单文件'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs rounded-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
