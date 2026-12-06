/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Maximize2,
  User,
  Clock,
  RefreshCw,
  Compass,
  Cloud,
  Share2,
  Bell,
  Monitor,
  LayoutDashboard,
  ArrowLeftRight,
  Landmark,
  FileCode2,
  Settings,
  Activity,
  Video,
  Shield,
  Cpu,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowRight,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { QuickFilterRow, SimulationOutcome, UserRole } from './types';
import { NETWORK_INTERFACES } from './utils/mockDataAndExport';
import { PacketDownloadTab } from './components/PacketDownloadTab';
import { LongPeriodIpQueryTab } from './components/LongPeriodIpQueryTab';

type DecodeTabKey = 'packet_download' | 'long_period_ip' | 'feature_analysis' | 'hex_alert';

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: 'zhisou', label: '智搜', icon: Search },
  { id: 'zhisu', label: '智溯', icon: Compass },
  { id: 'yiyun', label: '逸云', icon: Cloud },
  { id: 'tuopu', label: '拓扑', icon: Share2 },
  { id: 'gaojing', label: '告警', icon: Bell },
  { id: 'jiankong', label: '监控', icon: Monitor },
  { id: 'daping', label: '大屏', icon: LayoutDashboard },
  { id: 'jiaoyi', label: '交易', icon: ArrowLeftRight },
  { id: 'zhengquan', label: '证券', icon: Landmark },
  { id: 'jiema', label: '解码', icon: FileCode2 },
  { id: 'peizhi', label: '配置', icon: Settings },
  { id: 'netflow', label: 'NetFlow', icon: Activity },
  { id: 'yingshipin', label: '音视频', icon: Video },
  { id: 'fanghuoqiang', label: '防火墙', icon: Shield },
  { id: 'fuzai', label: '负载', icon: Cpu },
];

export default function App() {
  const [activeNavId, setActiveNavId] = useState<string>('jiema');
  const [activeDecodeTab, setActiveDecodeTab] = useState<DecodeTabKey>('long_period_ip');
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [sidebarCompact, setSidebarCompact] = useState<boolean>(false);

  // Global top-right time bar (matching screenshot: 2026-12-06 20:40 ~ 2026-12-06 21:40)
  const [globalStart, setGlobalStart] = useState<string>('2026-12-06 20:40');
  const [globalEnd, setGlobalEnd] = useState<string>('2026-12-06 21:40');

  // Prefill bridge when switching from PacketDownloadTab to LongPeriodIpQueryTab
  const [prefillInterfaceId, setPrefillInterfaceId] = useState<string | undefined>(undefined);
  const [prefillRows, setPrefillRows] = useState<QuickFilterRow[] | undefined>(undefined);

  // Simplified Data Simulator (模拟数据器) state placed to the left of the time selector
  const [simOutcome, setSimOutcome] = useState<SimulationOutcome>('normal');
  const [forcePreEstimateOver1M, setForcePreEstimateOver1M] = useState<boolean>(false);
  const [interfaceLoadFailed, setInterfaceLoadFailed] = useState<boolean>(false);
  const [simTokenExpiredOnDownload, setSimTokenExpiredOnDownload] = useState<boolean>(false);
  const [previewFloatTriggerCount, setPreviewFloatTriggerCount] = useState<number>(0);
  const [showSimPopover, setShowSimPopover] = useState<boolean>(false);
  const simPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (simPopoverRef.current && !simPopoverRef.current.contains(e.target as Node)) {
        setShowSimPopover(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f0f2f5] text-gray-900 select-none">
      {/* Top Dark Header Bar (faithful to NGPM prototype screenshot) */}
      <header className="h-9 bg-[#18191c] text-white flex items-center justify-between px-3 border-b border-black shrink-0">
        {/* Zone 1: NGPM Wordmark */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <div className="flex items-center font-bold text-base tracking-wider">
            <span className="text-white">N</span>
            <span className="text-[#0091ff]">G</span>
            <span className="text-amber-400 text-xs -ml-0.5 mr-0.5">●</span>
            <span className="text-white">PM</span>
          </div>
        </div>

        {/* Zone 2: System Context Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-xs text-gray-400">
          <button
            type="button"
            onClick={() => {
              setActiveNavId('jiema');
              setActiveDecodeTab('packet_download');
            }}
            className={`hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeDecodeTab === 'packet_download' ? 'text-white font-medium' : ''
            }`}
          >
            短周期数据包下载
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveNavId('jiema');
              setActiveDecodeTab('long_period_ip');
            }}
            className={`hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeDecodeTab === 'long_period_ip' ? 'text-[#0091ff] font-medium' : ''
            }`}
          >
            长周期IP地址查询 (PRD v1.4)
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveNavId('jiema');
              setActiveDecodeTab('feature_analysis');
            }}
            className={`hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeDecodeTab === 'feature_analysis' ? 'text-white font-medium' : ''
            }`}
          >
            报文特征分析
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveNavId('jiema');
              setActiveDecodeTab('hex_alert');
            }}
            className={`hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeDecodeTab === 'hex_alert' ? 'text-white font-medium' : ''
            }`}
          >
            HEX载荷告警
          </button>
        </nav>

        {/* Zone 3: Role Switcher & User Profile (matches admin on top right of screenshot) */}
        <div className="flex items-center gap-3 text-xs text-gray-300 shrink-0">
          <div className="flex items-center gap-1.5 bg-[#25272c] px-2 py-0.5 rounded-xs border border-gray-700">
            <span className="text-[11px] text-gray-400">视角切换(第十一节权限)：</span>
            <button
              type="button"
              onClick={() => setUserRole(userRole === 'admin' ? 'operator' : 'admin')}
              className="text-[11px] text-[#0091ff] hover:underline font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              {userRole === 'admin' ? 'admin (管理员:全部接口/全部任务)' : 'operator (普通用户:仅本人权限)'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="text-gray-400 hover:text-white cursor-pointer"
            title="切换全屏"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1 text-gray-200">
            <User className="w-3.5 h-3.5 text-gray-400" />
            <span>{userRole === 'admin' ? 'admin' : 'operator'}</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Container: Left Dark Sidebar + Right Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Vertical Navigation Sidebar (faithful to screenshot) */}
        <aside
          className={`${
            sidebarCompact ? 'w-11' : 'w-13'
          } bg-[#1e2024] text-gray-400 flex flex-col justify-between shrink-0 border-r border-black/40 transition-all`}
        >
          <div className="divide-y divide-white/5">
            {SIDEBAR_ITEMS.map((item) => {
              const IconComp = item.icon;
              const isActive = activeNavId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNavId(item.id)}
                  className={`w-full py-2 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0091ff] text-white font-medium'
                      : 'hover:bg-white/5 hover:text-gray-200'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  {!sidebarCompact && (
                    <span className="text-[10px] leading-tight whitespace-nowrap">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSidebarCompact((v) => !v)}
            className="w-full py-2.5 flex items-center justify-center text-gray-400 hover:text-white border-t border-white/10 cursor-pointer"
            title={sidebarCompact ? '展开导航文字' : '收起导航文字'}
          >
            {sidebarCompact ? (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            )}
          </button>
        </aside>

        {/* Right Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Sub-Header Bar: 解码中心 + Tabs + Simplified Red-Marked 模拟数据器 + Top-Right Time Control */}
          <div className="h-12 bg-white border-b border-gray-200 px-6 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-10 h-full">
              {/* 解码中心 Title with Blue Icon */}
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-xs bg-[#0091ff] flex items-center justify-center text-white">
                  <FileCode2 className="w-3.5 h-3.5" />
                </div>
                <span className="text-sm font-bold text-gray-800 whitespace-nowrap">
                  解码中心
                </span>
              </div>

              {/* Navigation Tabs inside 解码中心 (per PRD 15.1 Wireframe) */}
              <div className="flex items-center gap-8 h-full text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveNavId('jiema');
                    setActiveDecodeTab('packet_download');
                  }}
                  className={`h-full inline-flex items-center border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeDecodeTab === 'packet_download'
                      ? 'border-[#0091ff] text-[#0091ff] font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  数据包下载
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveNavId('jiema');
                    setActiveDecodeTab('long_period_ip');
                  }}
                  className={`h-full inline-flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeDecodeTab === 'long_period_ip'
                      ? 'border-[#0091ff] text-[#0091ff] font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <span>长周期IP地址查询</span>
                  <span className="text-[10px] text-[#0091ff] font-mono">NEW</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveNavId('jiema');
                    setActiveDecodeTab('feature_analysis');
                  }}
                  className={`h-full inline-flex items-center border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeDecodeTab === 'feature_analysis'
                      ? 'border-[#0091ff] text-[#0091ff] font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  特征分析
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveNavId('jiema');
                    setActiveDecodeTab('hex_alert');
                  }}
                  className={`h-full inline-flex items-center border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeDecodeTab === 'hex_alert'
                      ? 'border-[#0091ff] text-[#0091ff] font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  HEX告警
                </button>
              </div>
            </div>

            {/* Right Controls: Simplified Red-Marked 模拟数据器 (Left of Time Selector) + Time Range Control */}
            <div className="flex items-center gap-2.5 shrink-0">
              {/* 简化版红色标记「模拟数据器」置于时间选择器左侧 */}
              <div className="relative" ref={simPopoverRef}>
                <div className="flex items-center h-7 border border-red-500 rounded-xs bg-red-50/80 text-xs overflow-hidden">
                  <span className="h-full px-2 bg-red-600 text-white font-semibold text-[11px] flex items-center gap-1 whitespace-nowrap">
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>模拟数据器</span>
                  </span>
                  <select
                    value={simOutcome}
                    onChange={(e) => {
                      setSimOutcome(e.target.value as SimulationOutcome);
                      setActiveNavId('jiema');
                      setActiveDecodeTab('long_period_ip');
                    }}
                    className="h-full px-1.5 text-[11px] bg-transparent text-red-700 font-medium focus:outline-none cursor-pointer"
                    title="提交后任务执行结果模拟"
                  >
                    <option value="normal">1. 正常完成</option>
                    <option value="truncated">2. 结果截断(100万)</option>
                    <option value="empty">3. 查询结果为空</option>
                    <option value="timeout_fail">4. CK查询超时失败</option>
                    <option value="ck_unavailable">5. CK连接不可用</option>
                    <option value="disk_full">6. 存储配额不足</option>
                    <option value="queue_busy">7. 并发队列排队</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowSimPopover((v) => !v)}
                    className="h-full px-2 border-l border-red-300 text-[11px] text-red-700 hover:bg-red-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title="更多异常拦截开关与完成浮窗预览"
                  >
                    <span>异常配置</span>
                    {(forcePreEstimateOver1M || interfaceLoadFailed || simTokenExpiredOnDownload) && (
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                    )}
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>

                {showSimPopover && (
                  <div className="absolute right-0 top-8 z-50 w-72 bg-white border border-red-400 rounded-xs shadow-lg p-3 text-xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-red-100 pb-1.5">
                      <span className="font-semibold text-red-600 flex items-center gap-1">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>模拟数据器 · 异常与浮窗控制</span>
                      </span>
                      <span className="text-[10px] text-red-500 font-mono">PRD v1.4</span>
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer text-gray-700 hover:text-gray-900">
                        <input
                          type="checkbox"
                          checked={forcePreEstimateOver1M}
                          onChange={(e) => {
                            setForcePreEstimateOver1M(e.target.checked);
                            setActiveNavId('jiema');
                            setActiveDecodeTab('long_period_ip');
                          }}
                          className="accent-red-600"
                        />
                        <span>模拟提交前估算 &gt;100万行拦截</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-gray-700 hover:text-gray-900">
                        <input
                          type="checkbox"
                          checked={interfaceLoadFailed}
                          onChange={(e) => {
                            setInterfaceLoadFailed(e.target.checked);
                            setActiveNavId('jiema');
                            setActiveDecodeTab('long_period_ip');
                          }}
                          className="accent-red-600"
                        />
                        <span>模拟接口元数据加载失败</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-gray-700 hover:text-gray-900">
                        <input
                          type="checkbox"
                          checked={simTokenExpiredOnDownload}
                          onChange={(e) => {
                            setSimTokenExpiredOnDownload(e.target.checked);
                            setActiveNavId('jiema');
                            setActiveDecodeTab('long_period_ip');
                          }}
                          className="accent-red-600"
                        />
                        <span>模拟下载链接 Token 过期(24h)</span>
                      </label>
                    </div>

                    <div className="pt-1 border-t border-red-100">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNavId('jiema');
                          setActiveDecodeTab('long_period_ip');
                          setPreviewFloatTriggerCount((c) => c + 1);
                          setShowSimPopover(false);
                        }}
                        className="w-full py-1.5 text-center text-xs text-red-600 font-medium border border-red-300 bg-red-50 hover:bg-red-100 rounded-xs cursor-pointer"
                      >
                        立即预览「任务完成浮窗」
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Time Range Selector */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center h-7 border border-gray-300 rounded-xs bg-white overflow-hidden text-xs">
                  <div className="px-2 h-full flex items-center bg-gray-50 border-r border-gray-200 text-gray-500">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    value={globalStart}
                    onChange={(e) => setGlobalStart(e.target.value)}
                    className="w-28 px-2 text-center font-mono text-[11px] text-gray-700 focus:outline-none tabular-nums"
                  />
                  <span className="text-gray-400 px-1">~</span>
                  <input
                    type="text"
                    value={globalEnd}
                    onChange={(e) => setGlobalEnd(e.target.value)}
                    className="w-28 px-2 text-center font-mono text-[11px] text-gray-700 focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {}}
                    className="h-full px-2 bg-[#0091ff] hover:bg-[#007acc] text-white flex items-center justify-center cursor-pointer"
                    title="应用时间窗"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGlobalStart('2026-12-06 20:40');
                    setGlobalEnd('2026-12-06 21:40');
                  }}
                  className="h-7 w-7 border border-gray-300 rounded-xs bg-white hover:bg-gray-50 flex items-center justify-center text-gray-600 cursor-pointer"
                  title="重置时间窗口"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Main Viewport Canvas */}
          <main className="p-4 flex-1 select-text">
            {activeNavId !== 'jiema' ? (
              <div className="bg-white border border-gray-200 rounded-sm p-10 text-center space-y-3">
                <div className="text-sm font-semibold text-gray-800">
                  当前所在模块：{SIDEBAR_ITEMS.find((i) => i.id === activeNavId)?.label}
                </div>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  本原型聚焦于「NGPM / 解码中心」下的「数据包下载」与新增「长周期IP地址查询 (PRD v1.4)」交互实现。
                </p>
                <button
                  type="button"
                  onClick={() => setActiveNavId('jiema')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0091ff] text-white text-xs rounded-xs cursor-pointer"
                >
                  <span>返回解码中心</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                {activeDecodeTab === 'packet_download' && (
                  <PacketDownloadTab
                    interfaces={NETWORK_INTERFACES.filter((i) =>
                      i.allowedRoles.includes(userRole)
                    )}
                    globalTimeStart={globalStart}
                    globalTimeEnd={globalEnd}
                    onSwitchToLongPeriod={(ifId, rows) => {
                      setPrefillInterfaceId(ifId);
                      setPrefillRows(rows);
                      setActiveDecodeTab('long_period_ip');
                    }}
                  />
                )}

                {activeDecodeTab === 'long_period_ip' && (
                  <LongPeriodIpQueryTab
                    interfaces={NETWORK_INTERFACES}
                    currentUserRole={userRole}
                    prefillInterfaceId={prefillInterfaceId}
                    prefillRows={prefillRows}
                    simOutcome={simOutcome}
                    forcePreEstimateOver1M={forcePreEstimateOver1M}
                    interfaceLoadFailed={interfaceLoadFailed}
                    onResetInterfaceLoadFailed={() => setInterfaceLoadFailed(false)}
                    simTokenExpiredOnDownload={simTokenExpiredOnDownload}
                    previewFloatTriggerCount={previewFloatTriggerCount}
                  />
                )}

                {activeDecodeTab === 'feature_analysis' && (
                  <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-800">
                          报文特征分析（载荷指纹与协议分布）
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          分析窗口：{globalStart} ~ {globalEnd}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveDecodeTab('long_period_ip')}
                        className="px-3 py-1.5 bg-[#0091ff] text-white text-xs rounded-xs cursor-pointer"
                      >
                        切换到长周期IP地址查询
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-xs">
                      <div className="p-4 bg-[#f7f8fa] border border-gray-200 rounded-xs">
                        <div className="text-gray-500">TLS 1.3 握手报文占比</div>
                        <div className="text-lg font-mono font-semibold text-gray-900 mt-1 tabular-nums">
                          64.8%
                        </div>
                        <div className="text-[11px] text-gray-500 mt-1">
                          主要分布于核心汇聚链路 ETH_100G_01 端口 443
                        </div>
                      </div>
                      <div className="p-4 bg-[#f7f8fa] border border-gray-200 rounded-xs">
                        <div className="text-gray-500">长连接重传率均值</div>
                        <div className="text-lg font-mono font-semibold text-gray-900 mt-1 tabular-nums">
                          0.18%
                        </div>
                        <div className="text-[11px] text-gray-500 mt-1">
                          基线正常，未见大面积 TCP 零窗口阻塞
                        </div>
                      </div>
                      <div className="p-4 bg-[#f7f8fa] border border-gray-200 rounded-xs">
                        <div className="text-gray-500">异常大小包比率 (&lt;64B)</div>
                        <div className="text-lg font-mono font-semibold text-amber-700 mt-1 tabular-nums">
                          4.2%
                        </div>
                        <div className="text-[11px] text-gray-500 mt-1">
                          建议对可疑源 IP 集合发起 7 天长周期回溯
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeDecodeTab === 'hex_alert' && (
                  <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-800">
                          HEX 原始载荷特征告警
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          命中特定十六进制特征码的实时会话告警记录
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveDecodeTab('long_period_ip')}
                        className="px-3 py-1.5 bg-[#0091ff] text-white text-xs rounded-xs cursor-pointer"
                      >
                        一键带入可疑 IP 至长周期查询
                      </button>
                    </div>
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#f7f8fa] border-b border-gray-200 text-gray-600">
                          <th className="py-2 px-3">告警时间</th>
                          <th className="py-2 px-3">命中 HEX 签名</th>
                          <th className="py-2 px-3">源 IP : 端口</th>
                          <th className="py-2 px-3">目的 IP : 端口</th>
                          <th className="py-2 px-3">采集接口</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 font-mono text-[11px] tabular-nums">
                        <tr>
                          <td className="py-2 px-3">2026-12-06 21:32:10</td>
                          <td className="py-2 px-3 text-red-600">0x474554202F2E2E2F (目录遍历特征)</td>
                          <td className="py-2 px-3">172.16.88.105:51204</td>
                          <td className="py-2 px-3">10.24.16.10:443</td>
                          <td className="py-2 px-3 font-sans">互联网边界DMZ出口_GE_10G_03</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-3">2026-12-06 21:18:44</td>
                          <td className="py-2 px-3 text-amber-700">0x16030100C8010000C4 (异常加密载荷)</td>
                          <td className="py-2 px-3">10.24.18.3:44892</td>
                          <td className="py-2 px-3">202.108.22.5:8443</td>
                          <td className="py-2 px-3 font-sans">核心汇聚链路_ETH_100G_01</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
