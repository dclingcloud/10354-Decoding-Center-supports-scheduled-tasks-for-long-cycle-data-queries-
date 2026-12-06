import React, { useState } from 'react';
import { Download, HelpCircle, MinusCircle, Plus, AlertCircle, ArrowRight } from 'lucide-react';
import { FilterMode, NetworkInterfaceOption, ProtocolType, QuickFilterRow } from '../types';
import { validateQuickFilterRows } from '../utils/ipAndFilterUtils';

interface PacketDownloadTabProps {
  interfaces: NetworkInterfaceOption[];
  globalTimeStart: string;
  globalTimeEnd: string;
  onSwitchToLongPeriod: (prefillInterfaceId?: string, prefillRows?: QuickFilterRow[]) => void;
}

export const PacketDownloadTab: React.FC<PacketDownloadTabProps> = ({
  interfaces,
  globalTimeStart,
  globalTimeEnd,
  onSwitchToLongPeriod,
}) => {
  const [selectedInterfaceId, setSelectedInterfaceId] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('quick');
  const [rows, setRows] = useState<QuickFilterRow[]>([
    {
      id: 'pcap-row-1',
      srcIp: '',
      srcPort: '',
      dstIp: '',
      dstPort: '',
      protocol: '全部',
    },
  ]);
  const [l2Vlan, setL2Vlan] = useState('');
  const [l2Mac, setL2Mac] = useState('');
  const [bpfExpr, setBpfExpr] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );
  const [showTooltip, setShowTooltip] = useState(false);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `pcap-row-${Date.now()}-${prev.length}`,
        srcIp: '',
        srcPort: '',
        dstIp: '',
        dstPort: '',
        protocol: '全部',
      },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (rows.length <= 1) {
      setRows([
        {
          id: 'pcap-row-1',
          srcIp: '',
          srcPort: '',
          dstIp: '',
          dstPort: '',
          protocol: '全部',
        },
      ]);
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRowChange = (
    id: string,
    field: keyof Omit<QuickFilterRow, 'id'>,
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
    setFeedback(null);
  };

  const handleDownloadPcap = () => {
    if (!selectedInterfaceId) {
      setFeedback({ type: 'error', text: '请先选择对象接口后再执行数据包下载。' });
      return;
    }
    if (filterMode === 'quick') {
      const errors = validateQuickFilterRows(rows);
      if (errors.length > 0) {
        setFeedback({ type: 'error', text: errors[0].message });
        return;
      }
    }

    const iface = interfaces.find((i) => i.id === selectedInterfaceId);
    setFeedback({
      type: 'success',
      text: `已触发短周期同步 PCAP 数据包下载：接口 [${iface?.code}]，时间窗 [${globalTimeStart} ~ ${globalTimeEnd}]（1小时窗口）。`,
    });

    const content = `NGPM PCAP Packet Capture Export\nInterface: ${iface?.name}\nWindow: ${globalTimeStart} ~ ${globalTimeEnd}\nFilter Mode: ${filterMode}\n`;
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NGPM_PCAP_${iface?.code}_${globalTimeStart.replace(/[:\s-]/g, '')}.pcap`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-sm shadow-xs border border-gray-200 p-8 min-h-[720px]">
      {/* Prompt banner linking short-term packet download with new Long-Period IP Query tab */}
      <div className="mb-6 flex items-center justify-between bg-[#f5f9ff] border border-[#cce4ff] px-4 py-2.5 rounded-sm text-xs text-gray-700">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#0091ff] shrink-0" />
          <span>
            当前「数据包下载」用于短周期（默认 1 小时窗）同步导出原始 PCAP 报文。若需回溯 <strong>6 小时 ~ 30 天</strong> 的批量 IP 通信明细并异步导出 Excel，请使用新增的「长周期IP地址查询」功能。
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSwitchToLongPeriod(selectedInterfaceId, rows)}
          className="inline-flex items-center gap-1 text-[#0091ff] hover:text-[#007acc] font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>前往长周期IP地址查询</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Form row 1: 接口选择 */}
      <div className="flex items-center mb-6">
        <label className="w-24 text-xs text-gray-600 shrink-0">接口选择</label>
        <div className="w-72">
          <select
            value={selectedInterfaceId}
            onChange={(e) => {
              setSelectedInterfaceId(e.target.value);
              setFeedback(null);
            }}
            className="w-full h-8 px-3 text-xs border border-gray-300 rounded-xs bg-white text-gray-800 focus:outline-none focus:border-[#0091ff]"
          >
            <option value="">请选择对象接口</option>
            {interfaces.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Form row 2: 过滤选择 */}
      <div className="flex items-center mb-5">
        <label className="w-24 text-xs text-gray-600 shrink-0">过滤选择</label>
        <div className="flex items-center gap-6 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="pcapFilterMode"
              checked={filterMode === 'quick'}
              onChange={() => setFilterMode('quick')}
              className="accent-[#0091ff]"
            />
            <span className={filterMode === 'quick' ? 'text-[#0091ff] font-medium' : 'text-gray-600'}>
              快速过滤器
            </span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="pcapFilterMode"
              checked={filterMode === 'l2'}
              onChange={() => setFilterMode('l2')}
              className="accent-[#0091ff]"
            />
            <span className={filterMode === 'l2' ? 'text-[#0091ff] font-medium' : 'text-gray-600'}>
              二层过滤器
            </span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="pcapFilterMode"
              checked={filterMode === 'advanced'}
              onChange={() => setFilterMode('advanced')}
              className="accent-[#0091ff]"
            />
            <span className={filterMode === 'advanced' ? 'text-[#0091ff] font-medium' : 'text-gray-600'}>
              高级过滤器
            </span>
          </label>
        </div>
      </div>

      {/* Filter Panel Box (faithful to prototype screenshot) */}
      <div className="ml-12 bg-[#f7f8fa] border border-gray-200/80 rounded-xs p-5 mb-6 min-h-[260px]">
        {filterMode === 'quick' && (
          <>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
              <div className="flex items-center gap-1.5 relative">
                <span className="text-xs font-semibold text-gray-800">快速过滤器</span>
                <button
                  type="button"
                  onClick={() => setShowTooltip((v) => !v)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer"
                  title="查看过滤规则说明"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
                {showTooltip && (
                  <div className="absolute left-20 top-0 z-20 w-80 p-2.5 bg-gray-800 text-white text-[11px] rounded-xs shadow-md">
                    同一行内各字段为「与 (AND)」关系；多行之间为「或 (OR)」关系。留空表示不限制该字段。
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#0091ff] border border-[#0091ff] bg-white hover:bg-[#f0f7ff] rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加新行</span>
              </button>
            </div>

            {/* Column headers */}
            <div className="grid grid-cols-12 gap-3 mb-2 text-xs text-gray-600">
              <div className="col-span-3">源IP</div>
              <div className="col-span-2">源端口</div>
              <div className="col-span-3">目的IP</div>
              <div className="col-span-2">目的端口</div>
              <div className="col-span-1">协议</div>
              <div className="col-span-1 text-center">移除</div>
            </div>

            {/* Filter Rows */}
            <div className="space-y-2.5">
              {rows.map((row) => (
                <div key={row.id} className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={row.srcIp}
                      onChange={(e) => handleRowChange(row.id, 'srcIp', e.target.value)}
                      placeholder="支持单个IP、离散IP、IP段，多个用逗号分隔"
                      className="w-full h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none focus:border-[#0091ff]"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={row.srcPort}
                      onChange={(e) => handleRowChange(row.id, 'srcPort', e.target.value)}
                      placeholder="支持单个端口、端口段、离散端口..."
                      className="w-full h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none focus:border-[#0091ff]"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={row.dstIp}
                      onChange={(e) => handleRowChange(row.id, 'dstIp', e.target.value)}
                      placeholder="支持单个IP、离散IP、IP段，多个用逗号分隔"
                      className="w-full h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none focus:border-[#0091ff]"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={row.dstPort}
                      onChange={(e) => handleRowChange(row.id, 'dstPort', e.target.value)}
                      placeholder="支持单个端口、端口段、离散端口..."
                      className="w-full h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none focus:border-[#0091ff]"
                    />
                  </div>
                  <div className="col-span-1">
                    <select
                      value={row.protocol}
                      onChange={(e) =>
                        handleRowChange(row.id, 'protocol', e.target.value as ProtocolType)
                      }
                      className="w-full h-8 px-2 text-xs bg-white border border-gray-300 rounded-xs text-gray-800 focus:outline-none focus:border-[#0091ff]"
                    >
                      <option value="全部">全部</option>
                      <option value="TCP">TCP</option>
                      <option value="UDP">UDP</option>
                      <option value="ICMP">ICMP</option>
                      <option value="其他">其他</option>
                    </select>
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                      title="移除该行"
                    >
                      <MinusCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {filterMode === 'l2' && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-gray-800 pb-3 border-b border-gray-200">
              二层过滤器 (VLAN / MAC 过滤)
            </div>
            <div className="grid grid-cols-2 gap-6 max-w-2xl">
              <div>
                <label className="block text-xs text-gray-600 mb-1.5">VLAN ID</label>
                <input
                  type="text"
                  value={l2Vlan}
                  onChange={(e) => setL2Vlan(e.target.value)}
                  placeholder="支持单个VLAN或范围 (1-4094)，如 100, 200-210"
                  className="w-full h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1.5">MAC 地址</label>
                <input
                  type="text"
                  value={l2Mac}
                  onChange={(e) => setL2Mac(e.target.value)}
                  placeholder="例如 00:1A:2B:3C:4D:5E"
                  className="w-full h-8 px-2.5 text-xs bg-white border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                />
              </div>
            </div>
          </div>
        )}

        {filterMode === 'advanced' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-gray-800 pb-3 border-b border-gray-200">
              高级过滤器 (BPF 表达式)
            </div>
            <textarea
              rows={4}
              value={bpfExpr}
              onChange={(e) => setBpfExpr(e.target.value)}
              placeholder="输入标准 BPF 过滤语法，例如：(host 10.24.16.10 or net 172.16.88.0/24) and tcp port 443"
              className="w-full p-2.5 text-xs font-mono bg-white border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
            />
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`ml-12 mb-4 px-3.5 py-2 rounded-xs text-xs border ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Download Button */}
      <div className="ml-12">
        <button
          type="button"
          onClick={handleDownloadPcap}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0091ff] hover:bg-[#007acc] text-white text-xs font-medium rounded-xs shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>下载</span>
        </button>
      </div>
    </div>
  );
};
