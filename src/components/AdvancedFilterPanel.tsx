import React, { useState } from 'react';
import { BookOpen, Plus, RotateCcw } from 'lucide-react';

export interface BpfTemplateItem {
  id: string;
  title: string;
  expr: string;
  description: string;
}

export const RECOMMENDED_BPF_TEMPLATES: BpfTemplateItem[] = [
  {
    id: 'tpl-1',
    title: '1. 过滤VLAN',
    expr: 'vlan 101',
    description: '过滤指定VLAN ID的数据包',
  },
  {
    id: 'tpl-2',
    title: '2. 过滤站点',
    expr: 'net 192.168.5.0/24',
    description: '过滤指定网段的数据包',
  },
  {
    id: 'tpl-3',
    title: '3. 过滤端口',
    expr: 'port 80',
    description: '过滤指定端口的数据包',
  },
  {
    id: 'tpl-4',
    title: '4. 过滤主机',
    expr: 'host 192.168.5.100',
    description: '过滤指定主机的数据包',
  },
  {
    id: 'tpl-5',
    title: '5. 过滤IP会话',
    expr: 'host 192.168.5.10 and host 192.168.5.11',
    description: '过滤指定IP会话的数据包',
  },
  {
    id: 'tpl-6',
    title: '6. 过滤MAC地址',
    expr: 'ether host 00:11:22:33:44:55',
    description: '过滤指定MAC地址的数据包',
  },
  {
    id: 'tpl-7',
    title: '7. 服务器访问',
    expr: 'src host 192.168.1.10 and dst host 10.168.1.67 and dst port 5432',
    description: '过滤指定源主机访问目的服务器端口的数据包',
  },
];

interface AdvancedFilterPanelProps {
  value: string;
  onChange: (nextExpr: string) => void;
}

export const AdvancedFilterPanel: React.FC<AdvancedFilterPanelProps> = ({
  value,
  onChange,
}) => {
  const [showDocPopover, setShowDocPopover] = useState(false);

  const handleAppendTemplate = (tplExpr: string) => {
    const current = value.trim();
    const nextValue = current ? `${current} ${tplExpr}` : tplExpr;
    onChange(nextValue);
  };

  return (
    <div className="border border-gray-200 rounded-xs bg-white flex flex-col md:flex-row overflow-hidden">
      {/* Left Column: 过滤器表达式 (matching 图2 & 图4) */}
      <div className="flex-1 flex flex-col border-b md:border-b-0 md:border-r border-gray-200">
        <div className="h-10 px-4 bg-[#f0f2f5] border-b border-gray-200 flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-800">过滤器表达式</span>
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-300 hover:bg-gray-50 rounded-xs text-xs text-gray-700 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-gray-500" />
            <span>重置</span>
          </button>
        </div>

        <div className="flex-1 p-4 bg-white">
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="手动输入BPF表达式或从右侧点击推荐模版进行快速填充..."
            className="w-full h-72 resize-none border-none bg-white text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none leading-relaxed"
          />
        </div>
      </div>

      {/* Right Column: 推荐完整链条 (matching 图2 & 图4) */}
      <div className="w-full md:w-[270px] shrink-0 flex flex-col bg-white relative">
        <div className="h-10 px-3.5 bg-[#f0f2f5] border-b border-gray-200 flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-800">推荐完整链条</span>
          <button
            type="button"
            onClick={() => setShowDocPopover((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-gray-300 hover:bg-gray-50 rounded-xs text-xs text-gray-700 cursor-pointer transition-colors"
          >
            <BookOpen className="w-3 h-3 text-[#0091ff]" />
            <span>过滤说明</span>
          </button>
        </div>

        {/* BPF Filter Syntax Guide Popover */}
        {showDocPopover && (
          <div className="absolute right-3 top-11 z-30 w-72 p-3 bg-[#1b1d21] text-white text-[11px] rounded-xs shadow-xl border border-gray-700 space-y-1.5">
            <div className="flex items-center justify-between border-b border-gray-700 pb-1 font-semibold text-gray-200">
              <span>BPF 过滤表达式语法说明</span>
              <button
                type="button"
                onClick={() => setShowDocPopover(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="text-gray-300 leading-relaxed space-y-1">
              <div>• 主机过滤：<code className="text-[#40a9ff]">host 192.168.1.1</code></div>
              <div>• 网段过滤：<code className="text-[#40a9ff]">net 192.168.5.0/24</code></div>
              <div>• 端口过滤：<code className="text-[#40a9ff]">port 80</code> 或 <code className="text-[#40a9ff]">dst port 443</code></div>
              <div>• VLAN 过滤：<code className="text-[#40a9ff]">vlan 101</code></div>
              <div>• MAC 过滤：<code className="text-[#40a9ff]">ether host 00:11:22:33:44:55</code></div>
              <div>• 逻辑组合：支持 <code className="text-[#40a9ff]">and</code>、<code className="text-[#40a9ff]">or</code>、<code className="text-[#40a9ff]">not</code> 组合条件</div>
            </div>
          </div>
        )}

        {/* Scrollable Recommended Template Cards */}
        <div className="p-2.5 space-y-2.5 max-h-[320px] overflow-y-auto">
          {RECOMMENDED_BPF_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              onClick={() => handleAppendTemplate(tpl.expr)}
              className="bg-[#edf4ff] hover:bg-[#e0ecff] rounded-xs p-2.5 cursor-pointer transition-colors group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-800">{tpl.title}</span>
                <Plus className="w-3.5 h-3.5 text-[#0091ff] group-hover:scale-110 transition-transform shrink-0" />
              </div>
              <div className="mt-1 text-xs text-[#0091ff] break-all leading-snug">
                {tpl.expr}
              </div>
              <div className="mt-1 text-[11px] text-gray-400 leading-snug">
                {tpl.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
