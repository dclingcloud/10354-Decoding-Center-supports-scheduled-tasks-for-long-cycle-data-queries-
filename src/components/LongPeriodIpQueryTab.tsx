import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Upload,
  Trash2,
  Plus,
  MinusCircle,
  HelpCircle,
  Download,
  RefreshCw,
  XCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Eye,
  Play,
  FileSpreadsheet,
  SlidersHorizontal,
  ShieldAlert,
  Info,
  ChevronDown,
  Activity,
} from 'lucide-react';
import {
  AuditLogItem,
  FilterMode,
  MatchDirection,
  NetworkInterfaceOption,
  ProtocolType,
  QueryTask,
  QuickFilterRow,
  SimulationOutcome,
  TimePreset,
  UserRole,
} from '../types';
import {
  computeAbsoluteTimeWindow,
  formatDateTimeGmt8,
  isQuickFilterRowEmpty,
  parseBatchIpInput,
  validateQuickFilterRows,
} from '../utils/ipAndFilterUtils';
import {
  exportTaskResultToExcelFile,
  generateSampleIpPairRecords,
  INITIAL_AUDIT_LOGS,
  INITIAL_TASKS,
  PRESET_BATCH_IP_49_VALID,
  PRESET_BATCH_IP_OVER_100,
  PRESET_BATCH_IP_WITH_INVALID,
} from '../utils/mockDataAndExport';
import { TaskDetailModal } from './TaskDetailModal';

interface LongPeriodIpQueryTabProps {
  interfaces: NetworkInterfaceOption[];
  currentUserRole: UserRole;
  prefillInterfaceId?: string;
  prefillRows?: QuickFilterRow[];
  simOutcome: SimulationOutcome;
  forcePreEstimateOver1M: boolean;
  interfaceLoadFailed: boolean;
  onResetInterfaceLoadFailed: () => void;
  simTokenExpiredOnDownload: boolean;
  previewFloatTriggerCount: number;
}

export const LongPeriodIpQueryTab: React.FC<LongPeriodIpQueryTabProps> = ({
  interfaces,
  currentUserRole,
  prefillInterfaceId,
  prefillRows,
  simOutcome,
  forcePreEstimateOver1M,
  interfaceLoadFailed,
  onResetInterfaceLoadFailed,
  simTokenExpiredOnDownload,
  previewFloatTriggerCount,
}) => {
  // 1. Interface selection (FR-02 & Section 12)
  const [selectedInterfaceId, setSelectedInterfaceId] = useState<string>(
    prefillInterfaceId || 'if-core-01'
  );
  const [interfaceSearch, setInterfaceSearch] = useState<string>('');
  const [interfaceDropdownOpen, setInterfaceDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 2. Time range selection & relative-to-absolute freezing (FR-03)
  const [timePreset, setTimePreset] = useState<TimePreset>('7d');
  const [customStartTime, setCustomStartTime] = useState<string>('2026-11-29 21:40');
  const [customEndTime, setCustomEndTime] = useState<string>('2026-12-06 21:40');

  // 3. Mutually exclusive query condition mode: 'batch_ip' OR 'filter' (只能选择一项进行查询)
  const [queryConditionType, setQueryConditionType] = useState<'batch_ip' | 'filter'>('batch_ip');

  // 4. Batch IP Input (FR-13)
  const [batchIpText, setBatchIpText] = useState<string>(PRESET_BATCH_IP_49_VALID);
  const [matchDirection, setMatchDirection] = useState<MatchDirection>('both');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 5. Filter selection & Quick Filter rows (FR-04)
  const [filterMode, setFilterMode] = useState<FilterMode>('quick');
  const [filterRows, setFilterRows] = useState<QuickFilterRow[]>(
    prefillRows && prefillRows.length > 0
      ? prefillRows
      : [
          {
            id: 'qf-row-1',
            srcIp: '',
            srcPort: '',
            dstIp: '',
            dstPort: '443',
            protocol: 'TCP',
          },
        ]
  );
  const [l2Vlan, setL2Vlan] = useState<string>('');
  const [l2Mac, setL2Mac] = useState<string>('');
  const [advancedExpr, setAdvancedExpr] = useState<string>('');
  const [showFilterRuleTip, setShowFilterRuleTip] = useState<boolean>(false);

  // 6. Submission error / info banner
  const [submitAlert, setSubmitAlert] = useState<{
    type: 'error' | 'warning' | 'success';
    title: string;
    detail?: string;
  } | null>(null);

  // 7. Asynchronous Tasks & Completion Floating Modal (FR-06 ~ FR-12)
  const [tasks, setTasks] = useState<QueryTask[]>(INITIAL_TASKS);
  const [taskTab, setTaskTab] = useState<'active' | 'completed' | 'expired' | 'all'>('active');
  const [taskKeyword, setTaskKeyword] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedDetailTask, setSelectedDetailTask] = useState<QueryTask | null>(null);
  const [completionFloatTask, setCompletionFloatTask] = useState<QueryTask | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [showAuditModal, setShowAuditModal] = useState<boolean>(false);

  // Trigger completion float preview when clicked from top-bar 模拟数据器
  useEffect(() => {
    if (previewFloatTriggerCount > 0) {
      const sampleCompleted =
        tasks.find((t) => t.status === 'completed_truncated') ||
        tasks.find((t) => t.status === 'completed');
      if (sampleCompleted) {
        setCompletionFloatTask(sampleCompleted);
      }
    }
  }, [previewFloatTriggerCount, tasks]);

  // Sync prefill if passed from PacketDownloadTab
  useEffect(() => {
    if (prefillInterfaceId) {
      setSelectedInterfaceId(prefillInterfaceId);
    }
    if (prefillRows && prefillRows.length > 0) {
      setFilterRows(prefillRows);
      if (prefillRows.some((r) => !isQuickFilterRowEmpty(r))) {
        setQueryConditionType('filter');
      }
    }
  }, [prefillInterfaceId, prefillRows]);

  // Close searchable interface dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setInterfaceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Filter interfaces by current user role & search query
  const availableInterfaces = useMemo(() => {
    return interfaces.filter((item) => item.allowedRoles.includes(currentUserRole));
  }, [interfaces, currentUserRole]);

  const filteredInterfaces = useMemo(() => {
    const q = interfaceSearch.trim().toLowerCase();
    if (!q) return availableInterfaces;
    return availableInterfaces.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.lineType.toLowerCase().includes(q)
    );
  }, [availableInterfaces, interfaceSearch]);

  const currentInterface = useMemo(
    () => availableInterfaces.find((i) => i.id === selectedInterfaceId),
    [availableInterfaces, selectedInterfaceId]
  );

  // Parse Batch IP in real time
  const batchIpParseResult = useMemo(() => parseBatchIpInput(batchIpText, 100), [batchIpText]);

  // Validate Quick Filter rows in real time
  const filterValidationErrors = useMemo(() => {
    if (filterMode !== 'quick') return [];
    return validateQuickFilterRows(filterRows);
  }, [filterMode, filterRows]);

  // Count active filter constraints
  const activeFilterRows = useMemo(() => {
    if (filterMode === 'quick') {
      return filterRows.filter((r) => !isQuickFilterRowEmpty(r));
    }
    if (filterMode === 'l2') {
      return l2Vlan.trim() || l2Mac.trim()
        ? [{ id: 'l2', srcIp: l2Vlan, srcPort: '', dstIp: l2Mac, dstPort: '', protocol: '全部' as ProtocolType }]
        : [];
    }
    return advancedExpr.trim()
      ? [{ id: 'adv', srcIp: advancedExpr, srcPort: '', dstIp: '', dstPort: '', protocol: '全部' as ProtocolType }]
      : [];
  }, [filterMode, filterRows, l2Vlan, l2Mac, advancedExpr]);

  // Compute time window preview
  const timeWindowPreview = useMemo(
    () => computeAbsoluteTimeWindow(timePreset, customStartTime, customEndTime),
    [timePreset, customStartTime, customEndTime]
  );

  // Pre-submission lightweight scale estimation based on the single selected condition (批量IP OR 过滤选择)
  const estimatedRowCount = useMemo(() => {
    if (forcePreEstimateOver1M) return 1480000;
    const baseRpm = currentInterface ? currentInterface.baseRpm : 250;
    const hours = Math.max(1, timeWindowPreview.spanHours);

    if (queryConditionType === 'batch_ip') {
      if (batchIpParseResult.totalExpandedUniqueCount === 0) return 0;
      const batchFactor = Math.min(100, batchIpParseResult.totalExpandedUniqueCount) * 28;
      return Math.max(120, Math.round((baseRpm / 200) * hours * batchFactor));
    } else {
      if (activeFilterRows.length === 0) return 0;
      const filterFactor = activeFilterRows.length * 420;
      return Math.max(120, Math.round((baseRpm / 200) * hours * filterFactor));
    }
  }, [
    forcePreEstimateOver1M,
    queryConditionType,
    batchIpParseResult.totalExpandedUniqueCount,
    activeFilterRows.length,
    currentInterface,
    timeWindowPreview.spanHours,
  ]);

  // Background asynchronous task progression engine (advances queued/running/generating tasks every 1.4s)
  useEffect(() => {
    const timer = setInterval(() => {
      setTasks((prevTasks) => {
        let newlyFinishedTask: QueryTask | null = null;

        const nextTasks = prevTasks.map((task) => {
          if (task.status === 'queued') {
            if (task.simOutcome === 'queue_busy' && (task.queuePosition || 0) > 1) {
              return {
                ...task,
                queuePosition: (task.queuePosition || 2) - 1,
                estimatedWaitMin: Math.max(1, (task.estimatedWaitMin || 4) - 1),
              };
            }
            return {
              ...task,
              status: 'running' as const,
              progress: 12,
              completedShards: 0,
              queuePosition: undefined,
            };
          }

          if (task.status === 'running') {
            // Check simulated exceptions during execution
            if (task.simOutcome === 'ck_unavailable' && task.progress >= 25) {
              return {
                ...task,
                status: 'failed' as const,
                finishTime: formatDateTimeGmt8(new Date()) + ':30',
                failureReason: '数据源暂时不可用（ClickHouse 只读副本节点连接失败，请稍后重试）',
              };
            }

            if (task.simOutcome === 'timeout_fail' && task.progress >= 45) {
              return {
                ...task,
                status: 'failed' as const,
                finishTime: formatDateTimeGmt8(new Date()) + ':45',
                autoRetried: true,
                failureReason:
                  '查询超时，系统已自动重试 1 次仍超阈值，请缩小时间范围或稍后重试',
              };
            }

            const stepInc = Math.max(15, Math.ceil(100 / Math.max(2, Math.min(6, task.totalShards))));
            const nextProgress = Math.min(90, task.progress + stepInc);
            const nextShards = Math.min(
              task.totalShards,
              Math.max(1, Math.floor((nextProgress / 90) * task.totalShards))
            );

            if (nextProgress >= 90) {
              return {
                ...task,
                status: 'generating' as const,
                progress: 94,
                completedShards: task.totalShards,
              };
            }

            return {
              ...task,
              progress: nextProgress,
              completedShards: nextShards,
            };
          }

          if (task.status === 'generating') {
            if (task.simOutcome === 'disk_full') {
              return {
                ...task,
                status: 'failed' as const,
                finishTime: formatDateTimeGmt8(new Date()) + ':50',
                failureReason: '存储配额已满，生成暂缓并已告警运维，请稍后重试',
              };
            }

            const nowStr = formatDateTimeGmt8(new Date()) + ':55';

            if (task.simOutcome === 'empty') {
              const finishedEmpty: QueryTask = {
                ...task,
                status: 'completed_empty',
                progress: 100,
                finishTime: nowStr,
                durationSec: 18,
                resultRows: 0,
                fileSize: '—',
              };
              return finishedEmpty;
            }

            if (task.simOutcome === 'truncated') {
              const finishedTrunc: QueryTask = {
                ...task,
                status: 'completed_truncated',
                progress: 100,
                finishTime: nowStr,
                durationSec: 46,
                resultRows: 1000000,
                fileSize: '76.4 MB',
              };
              newlyFinishedTask = finishedTrunc;
              return finishedTrunc;
            }

            const finalRows =
              task.resultRows && task.resultRows > 0
                ? Math.min(985000, task.resultRows)
                : 324580;
            const sizeMb = Math.max(1.2, Number(((finalRows / 1000000) * 76.4).toFixed(1)));
            const finishedNormal: QueryTask = {
              ...task,
              status: 'completed',
              progress: 100,
              finishTime: nowStr,
              durationSec: 29,
              resultRows: finalRows,
              fileSize: `${sizeMb} MB`,
            };
            newlyFinishedTask = finishedNormal;
            return finishedNormal;
          }

          return task;
        });

        if (newlyFinishedTask) {
          setCompletionFloatTask(newlyFinishedTask);
        }

        return nextTasks;
      });
    }, 1400);

    return () => clearInterval(timer);
  }, []);

  // File import handler (.txt / .csv)
  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      setBatchIpText((prev) => (prev.trim() ? `${prev.trim()}\n${content.trim()}` : content.trim()));
      setSubmitAlert({
        type: 'success',
        title: `已从文件 "${file.name}" 导入 IP 列表，系统已自动完成解析、去重与合法性校验。`,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Add / Remove / Update Quick Filter row
  const handleAddFilterRow = () => {
    setFilterRows((prev) => [
      ...prev,
      {
        id: `qf-row-${Date.now()}-${prev.length}`,
        srcIp: '',
        srcPort: '',
        dstIp: '',
        dstPort: '',
        protocol: '全部',
      },
    ]);
  };

  const handleRemoveFilterRow = (id: string) => {
    if (filterRows.length <= 1) {
      setFilterRows([
        {
          id: 'qf-row-1',
          srcIp: '',
          srcPort: '',
          dstIp: '',
          dstPort: '',
          protocol: '全部',
        },
      ]);
      return;
    }
    setFilterRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleFilterRowChange = (
    id: string,
    field: keyof Omit<QuickFilterRow, 'id'>,
    value: string
  ) => {
    setFilterRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
    setSubmitAlert(null);
  };

  // Submit Query Task with full PRD v1.4 validations
  const handleSubmitTask = () => {
    setSubmitAlert(null);

    // 1. Validate interface selection (FR-01 & FR-02)
    if (interfaceLoadFailed) {
      setSubmitAlert({
        type: 'error',
        title: '接口列表加载失败，请先点击接口选择旁的「点击重试」恢复接口元数据后再提交',
      });
      return;
    }
    if (!selectedInterfaceId || !currentInterface) {
      setSubmitAlert({
        type: 'error',
        title: '请选择接口/链路',
        detail: '接口/链路为必填主输入维度（FR-01 / FR-02）。',
      });
      return;
    }

    // 2. Validate time range & max 30-day span (FR-03)
    const frozenWindow = computeAbsoluteTimeWindow(
      timePreset,
      customStartTime,
      customEndTime,
      new Date('2026-12-06T21:40:00')
    );
    if (frozenWindow.error) {
      setSubmitAlert({
        type: 'error',
        title: '时间范围校验未通过',
        detail: frozenWindow.error,
      });
      return;
    }

    // 3. Validate ONLY the currently selected condition mode ('batch_ip' OR 'filter')
    if (queryConditionType === 'batch_ip') {
      if (batchIpParseResult.invalidTokens.length > 0) {
        const firstErr = batchIpParseResult.invalidTokens[0];
        setSubmitAlert({
          type: 'error',
          title: `批量IP 包含 ${batchIpParseResult.invalidTokens.length} 个非法项，已阻止提交`,
          detail: `${firstErr.errorMsg}`,
        });
        return;
      }

      if (batchIpParseResult.isOverLimit) {
        setSubmitAlert({
          type: 'error',
          title: `单次最多 100 个 IP，请分批查询`,
          detail: `当前去重并展开 CIDR/IP 段后共识别 ${batchIpParseResult.totalExpandedUniqueCount} 个 IP，超过单次 100 个上限（FR-13）。`,
        });
        return;
      }

      if (batchIpParseResult.totalExpandedUniqueCount === 0) {
        setSubmitAlert({
          type: 'error',
          title: '请输入批量IP 地址',
          detail: '当前查询方式已选择「批量IP」，请至少输入 1 个有效 IP（或切换选择「过滤选择」进行查询）。',
        });
        return;
      }
    } else {
      if (filterValidationErrors.length > 0) {
        setSubmitAlert({
          type: 'error',
          title: '过滤条件存在非法 IP 或端口格式，请按提示修正',
          detail: filterValidationErrors.map((e) => e.message).join('；'),
        });
        return;
      }

      if (activeFilterRows.length === 0) {
        setSubmitAlert({
          type: 'error',
          title: '请填写至少一项有效过滤条件',
          detail: '当前查询方式已选择「过滤选择」，请填写至少一项过滤约束（或切换选择「批量IP」进行查询）。',
        });
        return;
      }
    }

    // 4. Defense Line 1: Pre-submission scale estimation check (> 1,000,000 rows blocked at submit stage, PRD 5.2)
    if (estimatedRowCount > 1000000) {
      setSubmitAlert({
        type: 'error',
        title: '预计结果超过 100 万行，请缩短时间范围或收紧查询条件',
        detail: `当前所选「${
          queryConditionType === 'batch_ip' ? '批量IP' : '过滤选择'
        }」查询条件轻量采样预估约 ${(estimatedRowCount / 10000).toFixed(
          1
        )} 万行，超过单任务 100 万行硬上限（第一道防线拦截）。`,
      });
      return;
    }

    // 5. Create solidified asynchronous task using ONLY the selected condition ('batch_ip' OR 'filter')
    const newTaskId = `T20261206-${String(tasks.length + 10).padStart(3, '0')}`;
    const submitTimestamp = '2026-12-06 21:40:18';
    const taskBatchIps =
      queryConditionType === 'batch_ip' ? batchIpParseResult.validUniqueIps : [];
    const taskFilterRows =
      queryConditionType === 'filter' ? JSON.parse(JSON.stringify(filterRows)) : [];
    const taskActiveFilterCount =
      queryConditionType === 'filter' ? activeFilterRows.length : 0;

    const sampleRecs = generateSampleIpPairRecords(
      currentInterface.name,
      frozenWindow.startTime,
      taskBatchIps,
      matchDirection,
      taskFilterRows,
      taskActiveFilterCount,
      25
    );

    const newTask: QueryTask = {
      id: newTaskId,
      creator: currentUserRole,
      creatorName: currentUserRole === 'admin' ? 'admin' : 'net_operator_01',
      interfaceId: currentInterface.id,
      interfaceName: currentInterface.name,
      timePreset,
      timePresetLabel: frozenWindow.label,
      frozenStartTime: frozenWindow.startTime,
      frozenEndTime: frozenWindow.endTime,
      spanHours: frozenWindow.spanHours,
      totalShards: frozenWindow.shardsCount,
      completedShards: 0,
      currentShardDate: frozenWindow.startTime.slice(0, 10),
      batchIps: taskBatchIps,
      batchIpRawInput: queryConditionType === 'batch_ip' ? batchIpText : '',
      matchDirection,
      filterMode,
      filterRows: taskFilterRows,
      activeFilterCount: taskActiveFilterCount,
      l2Vlan: queryConditionType === 'filter' ? l2Vlan : '',
      l2Mac: queryConditionType === 'filter' ? l2Mac : '',
      advancedExpr: queryConditionType === 'filter' ? advancedExpr : '',
      submitTime: submitTimestamp,
      status: 'queued',
      progress: 5,
      resultRows: estimatedRowCount,
      ttlRemainingDays: 7,
      queuePosition: simOutcome === 'queue_busy' ? 3 : 1,
      estimatedWaitMin: simOutcome === 'queue_busy' ? 5 : 1,
      sampleRecords: sampleRecs,
      simOutcome,
    };

    setTasks((prev) => [newTask, ...prev]);
    setTaskTab('active');

    // Record telemetry & audit event (PRD 10.3 query_submit)
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: submitTimestamp,
        user: newTask.creatorName,
        event: 'query_submit',
        taskId: newTaskId,
        detail: `接口=${currentInterface.code}, 固化时间窗=[${frozenWindow.startTime} ~ ${frozenWindow.endTime}], 查询模式=${
          queryConditionType === 'batch_ip'
            ? `批量IP(${taskBatchIps.length}个, 方向=${matchDirection})`
            : `过滤选择(${taskActiveFilterCount}组有效条件)`
        }`,
      },
      ...prev,
    ]);

    setSubmitAlert({
      type: 'success',
      title: `任务提交成功（响应耗时 0.18s ≤ 2s），任务 ID：${newTaskId}`,
      detail:
        simOutcome === 'queue_busy'
          ? `当前全局并发已达上限，任务已进入「排队中」（当前排队位置：第 3 位，预计等待约 5 分钟），相对时间已固化为 [${frozenWindow.startTime} ~ ${frozenWindow.endTime}]，排队不发生窗口漂移。`
          : `已按所选「${
              queryConditionType === 'batch_ip'
                ? `批量IP（共 ${taskBatchIps.length} 个去重IP）`
                : `过滤选择（共 ${taskActiveFilterCount} 组过滤条件）`
            }」固化绝对时间范围 [${frozenWindow.startTime} ~ ${frozenWindow.endTime}]，正在按 ${
              frozenWindow.shardsCount
            } 个天级分片调度 ClickHouse 只读副本。`,
    });
  };

  // Cancel running/queued task (FR-10)
  const handleCancelTask = (task: QueryTask) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: 'cancelled',
              finishTime: formatDateTimeGmt8(new Date()) + ':42',
            }
          : t
      )
    );
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: formatDateTimeGmt8(new Date()) + ':42',
        user: currentUserRole,
        event: 'task_cancel',
        taskId: task.id,
        detail: `用户主动取消任务，已中止后续 ClickHouse 分片查询并释放只读副本连接资源`,
      },
      ...prev,
    ]);
  };

  // Retry failed task preserving exact original frozen absolute time range and solidified IPs (FR-10)
  const handleRetryTask = (failedTask: QueryTask) => {
    const retryTaskId = `${failedTask.id}-R1`;
    const retriedTask: QueryTask = {
      ...failedTask,
      id: retryTaskId,
      submitTime: '2026-12-06 21:41:05',
      finishTime: undefined,
      status: 'queued',
      progress: 8,
      completedShards: 0,
      failureReason: undefined,
      retryFromTaskId: failedTask.id,
      simOutcome: 'normal', // succeed on retry
    };
    setTasks((prev) => [retriedTask, ...prev]);
    setTaskTab('active');
    setSubmitAlert({
      type: 'success',
      title: `已发起失败任务重试，生成新任务 ID：${retryTaskId}`,
      detail: `严格沿用首次提交时固化的绝对时间范围 [${failedTask.frozenStartTime} ~ ${failedTask.frozenEndTime}] 与原查询条件（FR-10）。`,
    });
  };

  // Delete task (FR-06)
  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: formatDateTimeGmt8(new Date()) + ':50',
        user: currentUserRole,
        event: 'task_delete',
        taskId,
        detail: '删除任务记录并清理关联缓存文件',
      },
      ...prev,
    ]);
  };

  // Download Excel with Token validity & permission check (FR-09, Section 11, Section 12)
  const handleDownloadTaskExcel = (task: QueryTask) => {
    if (simTokenExpiredOnDownload || task.tokenExpired) {
      setSubmitAlert({
        type: 'error',
        title: `下载失败 [${task.id}]：链接已过期，请重新生成`,
        detail:
          '安全鉴权拦截（PRD 第十一/十二节）：下载链接携带的临时签名 Token 已超过 24 小时有效期，系统已拒绝下载并记录安全审计日志。可关闭上方「模拟下载Token过期」开关后重试。',
      });
      return;
    }

    exportTaskResultToExcelFile(task);

    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: formatDateTimeGmt8(new Date()) + ':58',
        user: currentUserRole,
        event: 'result_download',
        taskId: task.id,
        detail: `导出格式=.xlsx/.csv单文件, 行数=${task.resultRows?.toLocaleString()}, 文件大小=${task.fileSize}, 截断标识=${
          task.status === 'completed_truncated' ? '是' : '否'
        }`,
      },
      ...prev,
    ]);
  };

  // Simulate advancing TTL by 7 days to trigger automatic expiration cleanup (FR-11)
  const handleSimulateTtlCleanup = () => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.status === 'completed' || t.status === 'completed_truncated') {
          if (t.ttlRemainingDays <= 6) {
            return {
              ...t,
              status: 'expired',
              ttlRemainingDays: 0,
              fileSize: '已清理',
            };
          }
          return {
            ...t,
            ttlRemainingDays: Math.max(1, t.ttlRemainingDays - 6),
          };
        }
        return t;
      })
    );
    setSubmitAlert({
      type: 'warning',
      title: '已执行 7 天 TTL 结果文件过期清理巡检（FR-11）',
      detail: '超过 7 天保留期的结果文件已从对象存储自动清理，对应任务已流转为「已过期」状态；剩余不足 1 天的任务已标记即将清理提醒。',
    });
  };

  // Filter tasks for display based on RBAC role, Tab, keyword, and status filter
  const visibleTasksByRole = useMemo(() => {
    if (currentUserRole === 'admin') return tasks;
    return tasks.filter((t) => t.creator === 'operator');
  }, [tasks, currentUserRole]);

  const tabCounts = useMemo(() => {
    const active = visibleTasksByRole.filter(
      (t) => t.status === 'queued' || t.status === 'running' || t.status === 'generating'
    ).length;
    const completed = visibleTasksByRole.filter(
      (t) =>
        t.status === 'completed' ||
        t.status === 'completed_truncated' ||
        t.status === 'completed_empty'
    ).length;
    const expired = visibleTasksByRole.filter((t) => t.status === 'expired').length;
    return {
      active,
      completed,
      expired,
      all: visibleTasksByRole.length,
    };
  }, [visibleTasksByRole]);

  const displayedTasks = useMemo(() => {
    return visibleTasksByRole.filter((t) => {
      if (taskTab === 'active') {
        if (t.status !== 'queued' && t.status !== 'running' && t.status !== 'generating')
          return false;
      } else if (taskTab === 'completed') {
        if (
          t.status !== 'completed' &&
          t.status !== 'completed_truncated' &&
          t.status !== 'completed_empty'
        )
          return false;
      } else if (taskTab === 'expired') {
        if (t.status !== 'expired') return false;
      }

      if (statusFilter !== 'ALL' && t.status !== statusFilter) {
        return false;
      }

      if (taskKeyword.trim()) {
        const q = taskKeyword.trim().toLowerCase();
        const matchId = t.id.toLowerCase().includes(q);
        const matchIf = t.interfaceName.toLowerCase().includes(q);
        const matchIp = t.batchIps.some((ip) => ip.includes(q));
        if (!matchId && !matchIf && !matchIp) return false;
      }

      return true;
    });
  }, [visibleTasksByRole, taskTab, statusFilter, taskKeyword]);

  // Helper to check if a specific filter row field has validation error
  const getFilterFieldError = (
    rowId: string,
    field: 'srcIp' | 'srcPort' | 'dstIp' | 'dstPort'
  ) => {
    return filterValidationErrors.find((e) => e.rowId === rowId && e.field === field);
  };

  return (
    <div className="space-y-4">
      {/* SECTION 1: QUERY CONDITION AREA (FR-01 ~ FR-05, FR-13) */}
      <div className="bg-white rounded-sm shadow-xs border border-gray-200 p-7">
        {/* Row 1: 接口选择 (FR-02) */}
        <div className="flex items-start mb-5">
          <label className="w-24 pt-1.5 text-xs text-gray-700 shrink-0 font-medium">
            <span className="text-red-500 mr-1">*</span>接口选择
          </label>
          <div className="flex items-center gap-3 flex-wrap">
            {interfaceLoadFailed ? (
              <div className="flex items-center gap-2 h-8 px-3 bg-red-50 border border-red-300 rounded-xs text-xs text-red-700">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>接口加载失败</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetInterfaceLoadFailed();
                    setSubmitAlert({
                      type: 'success',
                      title: '接口元数据已重新加载成功',
                    });
                  }}
                  className="ml-1 underline font-semibold hover:text-red-900 cursor-pointer"
                >
                  点击重试
                </button>
              </div>
            ) : (
              <div className="relative w-96" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setInterfaceDropdownOpen((v) => !v)}
                  className="w-full h-8 px-3 text-xs border border-gray-300 rounded-xs bg-white text-left flex items-center justify-between hover:border-[#0091ff] focus:outline-none focus:border-[#0091ff] cursor-pointer"
                >
                  <span className={currentInterface ? 'text-gray-800 truncate' : 'text-gray-400'}>
                    {currentInterface ? currentInterface.name : '请选择对象接口'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0 ml-2" />
                </button>

                {interfaceDropdownOpen && (
                  <div className="absolute left-0 top-9 z-30 w-full bg-white border border-gray-200 rounded-xs shadow-lg">
                    <div className="p-2 border-b border-gray-100">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
                        <input
                          type="text"
                          value={interfaceSearch}
                          onChange={(e) => setInterfaceSearch(e.target.value)}
                          placeholder="输入接口名称、编码或链路类型搜索..."
                          className="w-full h-7 pl-8 pr-2 text-xs border border-gray-200 rounded-xs focus:outline-none focus:border-[#0091ff]"
                        />
                      </div>
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-gray-50">
                      {filteredInterfaces.length === 0 ? (
                        <div className="p-3 text-center text-xs text-gray-400">
                          无匹配的接口对象
                        </div>
                      ) : (
                        filteredInterfaces.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedInterfaceId(item.id);
                              setInterfaceDropdownOpen(false);
                              setSubmitAlert(null);
                            }}
                            className={`w-full px-3 py-2 text-left text-xs hover:bg-[#f0f7ff] flex items-center justify-between cursor-pointer ${
                              selectedInterfaceId === item.id
                                ? 'bg-[#f0f7ff] text-[#0091ff] font-medium'
                                : 'text-gray-700'
                            }`}
                          >
                            <div className="truncate pr-2">{item.name}</div>
                            <div className="text-[11px] text-gray-400 font-mono shrink-0">
                              {item.bandwidth} · {item.lineType}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <span className="text-[11px] text-gray-400">
              {currentUserRole === 'admin'
                ? `管理员权限：可检索全部 ${availableInterfaces.length} 个采集接口`
                : `普通用户权限：仅展示本人已授权的 ${availableInterfaces.length} 个采集接口`}
            </span>
          </div>
        </div>

        {/* Row 2: 时间范围 (FR-03) */}
        <div className="flex items-start mb-5">
          <label className="w-24 pt-1 text-xs text-gray-700 shrink-0 font-medium">
            <span className="text-red-500 mr-1">*</span>时间范围
          </label>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              {(
                [
                  { key: '6h', label: '最近6小时' },
                  { key: '24h', label: '最近24小时' },
                  { key: '7d', label: '最近7天' },
                  { key: '30d', label: '最近30天' },
                  { key: 'custom', label: '自定义' },
                ] as { key: TimePreset; label: string }[]
              ).map((item) => (
                <label
                  key={item.key}
                  className="inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="longPeriodTimePreset"
                    checked={timePreset === item.key}
                    onChange={() => {
                      setTimePreset(item.key);
                      setSubmitAlert(null);
                    }}
                    className="accent-[#0091ff]"
                  />
                  <span
                    className={
                      timePreset === item.key
                        ? 'text-[#0091ff] font-medium'
                        : 'text-gray-700'
                    }
                  >
                    {item.label}
                  </span>
                </label>
              ))}

              {timePreset === 'custom' && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customStartTime}
                    onChange={(e) => {
                      setCustomStartTime(e.target.value);
                      setSubmitAlert(null);
                    }}
                    placeholder="YYYY-MM-DD HH:mm"
                    className="w-36 h-7 px-2.5 text-xs font-mono border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                  />
                  <span className="text-gray-400">~</span>
                  <input
                    type="text"
                    value={customEndTime}
                    onChange={(e) => {
                      setCustomEndTime(e.target.value);
                      setSubmitAlert(null);
                    }}
                    placeholder="YYYY-MM-DD HH:mm"
                    className="w-36 h-7 px-2.5 text-xs font-mono border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCustomStartTime('2026-10-15 00:00');
                      setCustomEndTime('2026-12-06 21:40');
                    }}
                    className="text-[11px] text-amber-700 hover:underline cursor-pointer"
                  >
                    [测试超30天跨度拦截]
                  </button>
                </div>
              )}
            </div>

            {/* Live frozen absolute window preview */}
            <div className="flex items-center gap-3 text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#0091ff]" />
                <span>提交时将固化绝对时间范围 (GMT+8)：</span>
                <strong className="font-mono text-gray-800 tabular-nums">
                  {timeWindowPreview.startTime} ~ {timeWindowPreview.endTime}
                </strong>
              </span>
              <span>·</span>
              <span>
                按天分片并行数：<strong className="font-mono text-gray-800">{timeWindowPreview.shardsCount}</strong> 片（单次最大可选跨度 30 天）
              </span>
              {timeWindowPreview.error && (
                <span className="text-red-600 font-medium">
                  · 校验提示：{timeWindowPreview.error}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Row 3: 查询方式 (默认选择批量IP查询) */}
        <div className="flex items-center mb-5">
          <label className="w-24 text-xs text-gray-700 shrink-0 font-medium">
            <span className="text-red-500 mr-1">*</span>查询方式
          </label>
          <div className="flex items-center gap-6 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="queryConditionType"
                checked={queryConditionType === 'batch_ip'}
                onChange={() => {
                  setQueryConditionType('batch_ip');
                  setSubmitAlert(null);
                }}
                className="accent-[#0091ff]"
              />
              <span
                className={
                  queryConditionType === 'batch_ip'
                    ? 'text-[#0091ff] font-medium'
                    : 'text-gray-700'
                }
              >
                批量IP查询
              </span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="queryConditionType"
                checked={queryConditionType === 'filter'}
                onChange={() => {
                  setQueryConditionType('filter');
                  setSubmitAlert(null);
                }}
                className="accent-[#0091ff]"
              />
              <span
                className={
                  queryConditionType === 'filter'
                    ? 'text-[#0091ff] font-medium'
                    : 'text-gray-700'
                }
              >
                过滤选择查询
              </span>
            </label>
          </div>
        </div>

        {/* Row 4: 当选择某一项查询时，只展示该项（去掉前边的字段名称标签，直接与上方控件左对齐） */}
        {queryConditionType === 'batch_ip' ? (
          <div className="ml-24 mb-6">
            <div
              className={`bg-[#f7f8fa] rounded-xs p-4 border ${
                batchIpParseResult.invalidTokens.length > 0 || batchIpParseResult.isOverLimit
                  ? 'border-red-400'
                  : 'border-gray-200/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2.5 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-800">
                    批量IP（最多 100 个，支持单 IP / CIDR / IP 段）
                  </span>
                  <span className="text-[11px] text-gray-500">
                    支持换行、逗号、空格、分号分隔，提交时自动解析、去重并固化
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBatchIpText(PRESET_BATCH_IP_49_VALID);
                      setSubmitAlert(null);
                    }}
                    className="px-2 py-1 text-[11px] text-gray-700 bg-white border border-gray-300 hover:border-[#0091ff] hover:text-[#0091ff] rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    示例：49个有效IP(含重复/CIDR/IP段)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBatchIpText(PRESET_BATCH_IP_WITH_INVALID);
                      setSubmitAlert(null);
                    }}
                    className="px-2 py-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 hover:border-amber-400 rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    示例：含非法格式IP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBatchIpText(PRESET_BATCH_IP_OVER_100);
                      setSubmitAlert(null);
                    }}
                    className="px-2 py-1 text-[11px] text-red-700 bg-red-50 border border-red-200 hover:border-red-400 rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    示例：超100个上限(120个)
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.csv"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#0091ff] bg-white border border-[#0091ff] hover:bg-[#f0f7ff] rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3 h-3" />
                    <span>导入文件 (.txt/.csv)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBatchIpText('');
                      setSubmitAlert(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-gray-600 bg-white border border-gray-300 hover:text-red-600 hover:border-red-300 rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>清空</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={3}
                value={batchIpText}
                onChange={(e) => {
                  setBatchIpText(e.target.value);
                  setSubmitAlert(null);
                }}
                placeholder="粘贴 IP / CIDR / IP 段（支持换行、逗号、空格、分号分隔，例如：10.24.16.10, 10.24.18.0/29, 172.16.88.101-172.16.88.120）"
                className={`w-full p-2.5 text-xs font-mono bg-white border rounded-xs focus:outline-none leading-relaxed ${
                  batchIpParseResult.invalidTokens.length > 0 || batchIpParseResult.isOverLimit
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-gray-300 focus:border-[#0091ff]'
                }`}
              />

              {/* Live feedback bar & Match Direction (FR-13) */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium text-gray-700">
                    已识别{' '}
                    <strong
                      className={`font-mono tabular-nums ${
                        batchIpParseResult.isOverLimit
                          ? 'text-red-600'
                          : batchIpParseResult.totalExpandedUniqueCount >= 85
                          ? 'text-amber-600'
                          : 'text-[#0091ff]'
                      }`}
                    >
                      {batchIpParseResult.totalExpandedUniqueCount} / 100
                    </strong>{' '}
                    个 IP
                  </span>

                  {batchIpParseResult.duplicateCount > 0 && (
                    <span className="text-gray-500">
                      （已自动去重 {batchIpParseResult.duplicateCount} 个重复项）
                    </span>
                  )}

                  {batchIpParseResult.totalExpandedUniqueCount >= 85 &&
                    !batchIpParseResult.isOverLimit && (
                      <span className="text-amber-600 font-medium">
                        · 接近单次 100 个上限
                      </span>
                    )}

                  {batchIpParseResult.isOverLimit && (
                    <span className="text-red-600 font-semibold">
                      · 已超出单次 100 个上限，请分批查询！
                    </span>
                  )}

                  {batchIpParseResult.invalidTokens.length > 0 ? (
                    <span className="text-red-600 font-semibold">
                      · 有 {batchIpParseResult.invalidTokens.length} 个非法项
                    </span>
                  ) : (
                    batchIpParseResult.totalExpandedUniqueCount > 0 && (
                      <span className="text-emerald-700">· 格式校验全部通过</span>
                    )
                  )}
                </div>

                {/* Match Direction selector */}
                <div className="flex items-center gap-4">
                  <span className="text-gray-600">匹配方向：</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="batchIpMatchDir"
                      checked={matchDirection === 'both'}
                      onChange={() => setMatchDirection('both')}
                      className="accent-[#0091ff]"
                    />
                    <span
                      className={
                        matchDirection === 'both'
                          ? 'text-[#0091ff] font-medium'
                          : 'text-gray-700'
                      }
                    >
                      源或目的 (默认)
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="batchIpMatchDir"
                      checked={matchDirection === 'src'}
                      onChange={() => setMatchDirection('src')}
                      className="accent-[#0091ff]"
                    />
                    <span
                      className={
                        matchDirection === 'src'
                          ? 'text-[#0091ff] font-medium'
                          : 'text-gray-700'
                      }
                    >
                      仅作为源
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="batchIpMatchDir"
                      checked={matchDirection === 'dst'}
                      onChange={() => setMatchDirection('dst')}
                      className="accent-[#0091ff]"
                    />
                    <span
                      className={
                        matchDirection === 'dst'
                          ? 'text-[#0091ff] font-medium'
                          : 'text-gray-700'
                      }
                    >
                      仅作为目的
                    </span>
                  </label>
                </div>
              </div>

              {/* Detailed invalid IP item messages */}
              {batchIpParseResult.invalidTokens.length > 0 && (
                <div className="mt-2 p-2.5 bg-red-50 border border-red-200 rounded-xs text-[11px] text-red-700 space-y-1">
                  {batchIpParseResult.invalidTokens.map((inv) => (
                    <div key={inv.index} className="flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>{inv.errorMsg}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="ml-24 mb-6">
            <div className="flex items-center gap-6 text-xs mb-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="longPeriodFilterMode"
                  checked={filterMode === 'quick'}
                  onChange={() => setFilterMode('quick')}
                  className="accent-[#0091ff]"
                />
                <span
                  className={
                    filterMode === 'quick'
                      ? 'text-[#0091ff] font-medium'
                      : 'text-gray-700'
                  }
                >
                  快速过滤器
                </span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="longPeriodFilterMode"
                  checked={filterMode === 'l2'}
                  onChange={() => setFilterMode('l2')}
                  className="accent-[#0091ff]"
                />
                <span
                  className={
                    filterMode === 'l2'
                      ? 'text-[#0091ff] font-medium'
                      : 'text-gray-700'
                  }
                >
                  二层过滤器
                </span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="longPeriodFilterMode"
                  checked={filterMode === 'advanced'}
                  onChange={() => setFilterMode('advanced')}
                  className="accent-[#0091ff]"
                />
                <span
                  className={
                    filterMode === 'advanced'
                      ? 'text-[#0091ff] font-medium'
                      : 'text-gray-700'
                  }
                >
                  高级过滤器
                </span>
              </label>
            </div>

            <div className="bg-[#f7f8fa] border border-gray-200/90 rounded-xs p-4">
              {filterMode === 'quick' && (
                <>
                  <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-200">
                    <div className="flex items-center gap-2 relative">
                      <span className="text-xs font-semibold text-gray-800">快速过滤器</span>
                      <button
                        type="button"
                        onClick={() => setShowFilterRuleTip((v) => !v)}
                        className="text-gray-400 hover:text-gray-600 cursor-pointer"
                        title="查看过滤行逻辑说明"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] text-gray-500">
                        行内各字段为「与 (AND)」关系，多行之间为「或 (OR)」关系
                      </span>
                      {showFilterRuleTip && (
                        <div className="absolute left-20 top-6 z-20 w-96 p-2.5 bg-gray-800 text-white text-[11px] rounded-xs shadow-md">
                          1. 源/目的 IP 支持：单 IP、CIDR、离散 IP（逗号或空格分隔）、IP 段（起-止）。
                          <br />
                          2. 源/目的端口支持：单端口 (1~65535)、端口段 (80-90)、离散端口 (80,443)。
                          <br />
                          3. 同一行内各字段为 AND 关系，多行之间为 OR 关系。
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterRows([
                            {
                              id: 'qf-row-err',
                              srcIp: '999.168.1.1',
                              srcPort: '70000',
                              dstIp: '',
                              dstPort: '443',
                              protocol: 'TCP',
                            },
                          ]);
                        }}
                        className="px-2 py-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                      >
                        示例：填充非法IP/端口测试定位
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFilterRows([
                            {
                              id: 'qf-row-empty',
                              srcIp: '',
                              srcPort: '',
                              dstIp: '',
                              dstPort: '',
                              protocol: '全部',
                            },
                          ]);
                        }}
                        className="px-2 py-1 text-[11px] text-gray-600 bg-white border border-gray-300 hover:text-red-600 hover:border-red-300 rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                      >
                        清空过滤行
                      </button>
                      <button
                        type="button"
                        onClick={handleAddFilterRow}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#0091ff] border border-[#0091ff] bg-white hover:bg-[#f0f7ff] rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>添加新行</span>
                      </button>
                    </div>
                  </div>

                  {/* Column Headers matching prototype screenshot */}
                  <div className="grid grid-cols-12 gap-3 mb-2 text-xs text-gray-600">
                    <div className="col-span-3">源IP</div>
                    <div className="col-span-2">源端口</div>
                    <div className="col-span-3">目的IP</div>
                    <div className="col-span-2">目的端口</div>
                    <div className="col-span-1">协议</div>
                    <div className="col-span-1 text-center">移除</div>
                  </div>

                  <div className="space-y-2.5">
                    {filterRows.map((row) => {
                      const srcIpErr = getFilterFieldError(row.id, 'srcIp');
                      const srcPortErr = getFilterFieldError(row.id, 'srcPort');
                      const dstIpErr = getFilterFieldError(row.id, 'dstIp');
                      const dstPortErr = getFilterFieldError(row.id, 'dstPort');

                      return (
                        <div key={row.id} className="grid grid-cols-12 gap-3 items-start">
                          <div className="col-span-3">
                            <input
                              type="text"
                              value={row.srcIp}
                              onChange={(e) =>
                                handleFilterRowChange(row.id, 'srcIp', e.target.value)
                              }
                              placeholder="支持单个IP、离散IP、IP段，多个用逗号分隔"
                              className={`w-full h-8 px-2.5 text-xs bg-white border rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none ${
                                srcIpErr
                                  ? 'border-red-500 bg-red-50/30'
                                  : 'border-gray-300 focus:border-[#0091ff]'
                              }`}
                            />
                            {srcIpErr && (
                              <div className="mt-1 text-[11px] text-red-600">
                                {srcIpErr.message}
                              </div>
                            )}
                          </div>

                          <div className="col-span-2">
                            <input
                              type="text"
                              value={row.srcPort}
                              onChange={(e) =>
                                handleFilterRowChange(row.id, 'srcPort', e.target.value)
                              }
                              placeholder="支持单个端口、端口段、离散端口..."
                              className={`w-full h-8 px-2.5 text-xs bg-white border rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none ${
                                srcPortErr
                                  ? 'border-red-500 bg-red-50/30'
                                  : 'border-gray-300 focus:border-[#0091ff]'
                              }`}
                            />
                            {srcPortErr && (
                              <div className="mt-1 text-[11px] text-red-600">
                                {srcPortErr.message}
                              </div>
                            )}
                          </div>

                          <div className="col-span-3">
                            <input
                              type="text"
                              value={row.dstIp}
                              onChange={(e) =>
                                handleFilterRowChange(row.id, 'dstIp', e.target.value)
                              }
                              placeholder="支持单个IP、离散IP、IP段，多个用逗号分隔"
                              className={`w-full h-8 px-2.5 text-xs bg-white border rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none ${
                                dstIpErr
                                  ? 'border-red-500 bg-red-50/30'
                                  : 'border-gray-300 focus:border-[#0091ff]'
                              }`}
                            />
                            {dstIpErr && (
                              <div className="mt-1 text-[11px] text-red-600">
                                {dstIpErr.message}
                              </div>
                            )}
                          </div>

                          <div className="col-span-2">
                            <input
                              type="text"
                              value={row.dstPort}
                              onChange={(e) =>
                                handleFilterRowChange(row.id, 'dstPort', e.target.value)
                              }
                              placeholder="支持单个端口、端口段、离散端口..."
                              className={`w-full h-8 px-2.5 text-xs bg-white border rounded-xs text-gray-800 placeholder:text-gray-300 focus:outline-none ${
                                dstPortErr
                                  ? 'border-red-500 bg-red-50/30'
                                  : 'border-gray-300 focus:border-[#0091ff]'
                              }`}
                            />
                            {dstPortErr && (
                              <div className="mt-1 text-[11px] text-red-600">
                                {dstPortErr.message}
                              </div>
                            )}
                          </div>

                          <div className="col-span-1">
                            <select
                              value={row.protocol}
                              onChange={(e) =>
                                handleFilterRowChange(
                                  row.id,
                                  'protocol',
                                  e.target.value as ProtocolType
                                )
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

                          <div className="col-span-1 flex justify-center pt-2">
                            <button
                              type="button"
                              onClick={() => handleRemoveFilterRow(row.id)}
                              className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                              title="移除该过滤行"
                            >
                              <MinusCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {filterMode === 'l2' && (
                <div className="grid grid-cols-2 gap-6 max-w-2xl">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1.5">VLAN ID</label>
                    <input
                      type="text"
                      value={l2Vlan}
                      onChange={(e) => setL2Vlan(e.target.value)}
                      placeholder="支持单个VLAN或范围 (1-4094)"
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
              )}

              {filterMode === 'advanced' && (
                <div>
                  <label className="block text-xs text-gray-600 mb-1.5">
                    高级过滤表达式 (ClickHouse WHERE 子句附加条件)
                  </label>
                  <input
                    type="text"
                    value={advancedExpr}
                    onChange={(e) => setAdvancedExpr(e.target.value)}
                    placeholder="例如：dst_port IN (443, 8443) AND protocol = 'TCP'"
                    className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submission Feedback Banner */}
        {submitAlert && (
          <div
            className={`ml-24 mb-5 p-3 rounded-xs border text-xs flex items-start gap-2.5 ${
              submitAlert.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-800'
                : submitAlert.type === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            {submitAlert.type === 'error' ? (
              <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : submitAlert.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <div className="font-semibold">{submitAlert.title}</div>
              {submitAlert.detail && (
                <div className="mt-0.5 text-[11px] opacity-90">{submitAlert.detail}</div>
              )}
            </div>
          </div>
        )}

        {/* Submit Action Bar (FR-05 & 15.1 Wireframe) */}
        <div className="ml-24 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleSubmitTask}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#0091ff] hover:bg-[#007acc] text-white text-xs font-medium rounded-xs shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>提交查询任务</span>
            </button>

            <div className="text-xs text-gray-600 flex items-center gap-2">
              <span>轻量采样规模预估：</span>
              <strong
                className={`font-mono tabular-nums ${
                  estimatedRowCount > 1000000 ? 'text-red-600' : 'text-gray-900'
                }`}
              >
                约 {estimatedRowCount.toLocaleString()} 行
              </strong>
              <span className="text-gray-400">|</span>
              <span>
                预计耗时：约{' '}
                <strong className="font-mono text-gray-800">
                  {Math.max(1, Math.ceil(timeWindowPreview.shardsCount * 1.5))}
                </strong>{' '}
                分钟
              </span>
            </div>
          </div>

          <div className="text-[11px] text-gray-500">
            结果硬上限 <strong>100 万行</strong>（单文件 Excel 交付，保留期 <strong>7 天</strong>） · 默认查 <strong>IP 对表</strong>（分钟级明细，不聚合）
          </div>
        </div>
      </div>

      {/* SECTION 2: MY TASKS LIST (FR-06 ~ FR-11) */}
      <div className="bg-white rounded-sm shadow-xs border border-gray-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-gray-200">
          <div className="flex items-center gap-6">
            <h3 className="text-sm font-semibold text-gray-900">我的任务</h3>

            {/* Status Tabs (FR-06: 进行中 / 已完成 / 已过期 / 全部) */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xs text-xs">
              {(
                [
                  { key: 'active', label: `进行中 (${tabCounts.active})` },
                  { key: 'completed', label: `已完成 (${tabCounts.completed})` },
                  { key: 'expired', label: `已过期 (${tabCounts.expired})` },
                  { key: 'all', label: `全部 (${tabCounts.all})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTaskTab(tab.key)}
                  className={`px-3 py-1 rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    taskTab === tab.key
                      ? 'bg-white text-[#0091ff] font-semibold shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Right filters & tools */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={taskKeyword}
                onChange={(e) => setTaskKeyword(e.target.value)}
                placeholder="搜索任务ID / 接口 / IP..."
                className="w-52 h-7 pl-8 pr-2.5 text-xs border border-gray-300 rounded-xs focus:outline-none focus:border-[#0091ff]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-7 px-2 text-xs border border-gray-300 rounded-xs bg-white text-gray-700 focus:outline-none focus:border-[#0091ff]"
            >
              <option value="ALL">全部状态明细</option>
              <option value="queued">排队中</option>
              <option value="running">执行中</option>
              <option value="generating">生成结果中</option>
              <option value="completed">已完成(正常)</option>
              <option value="completed_truncated">已完成(结果截断)</option>
              <option value="completed_empty">已完成(无匹配数据)</option>
              <option value="failed">失败</option>
              <option value="cancelled">已取消</option>
              <option value="expired">已过期</option>
            </select>

            <button
              type="button"
              onClick={handleSimulateTtlCleanup}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-gray-700 bg-white border border-gray-300 hover:border-[#0091ff] hover:text-[#0091ff] rounded-xs cursor-pointer whitespace-nowrap shrink-0"
              title="模拟时间推进触发 7 天 TTL 到期自动清理结果文件"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>模拟 7 天 TTL 过期清理</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAuditModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-gray-700 bg-white border border-gray-300 hover:border-[#0091ff] hover:text-[#0091ff] rounded-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Activity className="w-3.5 h-3.5 text-[#0091ff]" />
              <span>埋点与审计日志 ({auditLogs.length})</span>
            </button>
          </div>
        </div>

        {/* Tasks Table */}
        <div className="border border-gray-200 rounded-xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f7f8fa] border-b border-gray-200 text-gray-600">
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">任务 ID</th>
                <th className="py-2.5 px-3 font-medium">查询条件摘要 (固化时间窗 &amp; OR 条件)</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">提交时间</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">状态</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap w-44">分片进度</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">结果行数</th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                  文件大小 / TTL
                </th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayedTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-gray-400">
                    当前筛选条件下暂无查询任务，可在上方填写查询条件并点击「提交查询任务」创建。
                  </td>
                </tr>
              ) : (
                displayedTasks.map((t) => {
                  const dirShort =
                    t.matchDirection === 'both'
                      ? '源或目的'
                      : t.matchDirection === 'src'
                      ? '仅源'
                      : '仅目的';

                  const condParts: string[] = [];
                  if (t.batchIps.length > 0) {
                    condParts.push(`${t.batchIps.length}个IP(${dirShort})`);
                  }
                  if (t.activeFilterCount > 0) {
                    condParts.push(`${t.activeFilterCount}组过滤行`);
                  }

                  return (
                    <tr key={t.id} className="hover:bg-blue-50/30 transition-colors">
                      {/* Task ID */}
                      <td className="py-3 px-3 font-mono font-medium text-gray-900 whitespace-nowrap tabular-nums">
                        <div>{t.id}</div>
                        {t.retryFromTaskId && (
                          <div className="text-[10px] text-gray-400 font-sans">
                            重试自 {t.retryFromTaskId}
                          </div>
                        )}
                      </td>

                      {/* Query Condition Summary */}
                      <td className="py-3 px-3">
                        <div className="font-medium text-gray-800 truncate max-w-md">
                          {t.interfaceName}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5 flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
                          <span>
                            [{t.frozenStartTime} ~ {t.frozenEndTime}] ({t.timePresetLabel})
                          </span>
                          <span>·</span>
                          <span className="font-sans text-gray-700">
                            {condParts.join(' OR ')}
                          </span>
                        </div>
                        {t.failureReason && (
                          <div className="mt-1 text-[11px] text-red-600 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{t.failureReason}</span>
                          </div>
                        )}
                      </td>

                      {/* Submit Time */}
                      <td className="py-3 px-3 font-mono text-gray-600 whitespace-nowrap tabular-nums">
                        <div>{t.submitTime}</div>
                        <div className="text-[10px] text-gray-400 font-sans">
                          创建人: {t.creatorName}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {t.status === 'queued' && (
                          <div className="text-amber-700 font-medium">
                            排队中
                            {t.queuePosition && (
                              <div className="text-[10px] text-gray-500 font-normal">
                                第 {t.queuePosition} 位 · 约等 {t.estimatedWaitMin} 分钟
                              </div>
                            )}
                          </div>
                        )}
                        {t.status === 'running' && (
                          <div className="text-[#0091ff] font-medium">执行中 (CK检索)</div>
                        )}
                        {t.status === 'generating' && (
                          <div className="text-[#0091ff] font-medium">生成结果中 (流式写Excel)</div>
                        )}
                        {t.status === 'completed' && (
                          <div className="text-emerald-700 font-medium">已完成</div>
                        )}
                        {t.status === 'completed_truncated' && (
                          <div>
                            <div className="text-amber-700 font-semibold">已完成（结果截断）</div>
                            <div className="text-[10px] text-amber-600">
                              触顶 100 万行上限
                            </div>
                          </div>
                        )}
                        {t.status === 'completed_empty' && (
                          <div>
                            <div className="text-gray-700 font-medium">已完成</div>
                            <div className="text-[10px] text-gray-400">无匹配数据</div>
                          </div>
                        )}
                        {t.status === 'failed' && (
                          <div className="text-red-600 font-medium">
                            失败 {t.autoRetried ? '(已自动重试1次)' : ''}
                          </div>
                        )}
                        {t.status === 'cancelled' && (
                          <div className="text-gray-400">已取消</div>
                        )}
                        {t.status === 'expired' && (
                          <div>
                            <div className="text-gray-400 font-medium">已过期</div>
                            <div className="text-[10px] text-gray-400">
                              结果已清理，请重新查询
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Progress & Shards */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                          <span className="text-gray-700">{t.progress}%</span>
                          <span className="text-gray-400">
                            分片 {t.completedShards}/{t.totalShards} 天
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              t.status === 'failed'
                                ? 'bg-red-500'
                                : t.status === 'cancelled' || t.status === 'expired'
                                ? 'bg-gray-300'
                                : t.status === 'completed_truncated'
                                ? 'bg-amber-500'
                                : t.status === 'completed' || t.status === 'completed_empty'
                                ? 'bg-emerald-500'
                                : 'bg-[#0091ff]'
                            }`}
                            style={{ width: `${t.progress}%` }}
                          />
                        </div>
                      </td>

                      {/* Result Rows */}
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {t.resultRows !== undefined &&
                        (t.status === 'completed' ||
                          t.status === 'completed_truncated' ||
                          t.status === 'completed_empty' ||
                          t.status === 'expired') ? (
                          <div>
                            <span
                              className={
                                t.status === 'completed_truncated'
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-gray-900 font-medium'
                              }
                            >
                              {t.resultRows.toLocaleString()}
                            </span>
                            {t.status === 'completed_truncated' && (
                              <div className="text-[10px] text-amber-600 font-sans">
                                仅前100万行
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>

                      {/* File Size & TTL */}
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="text-gray-800">{t.fileSize || '—'}</div>
                        {(t.status === 'completed' || t.status === 'completed_truncated') && (
                          <div
                            className={`text-[10px] font-sans ${
                              t.ttlRemainingDays <= 1 ? 'text-amber-600 font-medium' : 'text-gray-400'
                            }`}
                          >
                            {t.ttlRemainingDays <= 1
                              ? '剩 1 天即将清理'
                              : `保留剩余 ${t.ttlRemainingDays} 天`}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailTask(t)}
                            className="inline-flex items-center gap-1 text-gray-600 hover:text-[#0091ff] cursor-pointer"
                            title="查看固化参数与IP对表明细抽检"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>详情/抽检</span>
                          </button>

                          {(t.status === 'completed' || t.status === 'completed_truncated') && (
                            <button
                              type="button"
                              onClick={() => handleDownloadTaskExcel(t)}
                              className="inline-flex items-center gap-1 text-[#0091ff] hover:text-[#007acc] font-medium cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>下载(Excel)</span>
                            </button>
                          )}

                          {(t.status === 'queued' || t.status === 'running') && (
                            <button
                              type="button"
                              onClick={() => handleCancelTask(t)}
                              className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-900 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>取消</span>
                            </button>
                          )}

                          {t.status === 'failed' && (
                            <button
                              type="button"
                              onClick={() => handleRetryTask(t)}
                              className="inline-flex items-center gap-1 text-[#0091ff] hover:text-[#007acc] font-medium cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>重试</span>
                            </button>
                          )}

                          {t.status !== 'queued' &&
                            t.status !== 'running' &&
                            t.status !== 'generating' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(t.id)}
                                className="text-gray-400 hover:text-red-600 cursor-pointer"
                                title="删除任务"
                              >
                                删除
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* FR-12 COMPLETION FLOATING POPUP (完成浮窗提示，参照 15.1 线框设计) */}
      {completionFloatTask && (
        <div className="fixed bottom-6 right-6 z-40 w-96 bg-white border border-gray-200 rounded-sm shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#1b1d21] text-white">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <FileSpreadsheet className="w-4 h-4 text-[#0091ff]" />
              <span>任务完成 · {completionFloatTask.id}</span>
            </div>
            <button
              type="button"
              onClick={() => setCompletionFloatTask(null)}
              className="text-gray-400 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="p-4 text-xs space-y-2.5">
            <div className="font-medium text-gray-900">
              {completionFloatTask.interfaceName} / {completionFloatTask.timePresetLabel} /{' '}
              {completionFloatTask.batchIps.length > 0
                ? `${completionFloatTask.batchIps.length}个IP`
                : `${completionFloatTask.activeFilterCount}组过滤条件`}{' '}
              查询已完成
            </div>

            <div className="flex items-center justify-between text-gray-600 bg-[#f7f8fa] px-3 py-2 rounded-xs border border-gray-200/80">
              <span>结果行数：</span>
              <strong className="font-mono text-sm text-gray-900 tabular-nums">
                {completionFloatTask.resultRows?.toLocaleString()} 行 ({completionFloatTask.fileSize})
              </strong>
            </div>

            {completionFloatTask.status === 'completed_truncated' && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xs text-[11px] font-medium flex items-start gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  结果已达 100 万行上限，仅返回前 100 万行，请缩小范围重查。
                </span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCompletionFloatTask(null)}
                className="px-3 py-1.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                稍后处理
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDownloadTaskExcel(completionFloatTask);
                  setCompletionFloatTask(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0091ff] hover:bg-[#007acc] text-white font-medium rounded-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载 Excel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Details & Sample Inspection Modal */}
      <TaskDetailModal
        task={selectedDetailTask}
        onClose={() => setSelectedDetailTask(null)}
        onDownload={handleDownloadTaskExcel}
      />

      {/* Telemetry & Security Audit Log Modal (PRD 10.3 & 11) */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-sm shadow-xl border border-gray-200 w-full max-w-4xl max-h-[82vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-3.5 bg-[#1b1d21] text-white">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Activity className="w-4 h-4 text-[#0091ff]" />
                <span>PRD 10.3 埋点事件与操作留痕审计日志</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-200 text-gray-600">
                    <th className="py-2 px-3 font-medium">触发时间</th>
                    <th className="py-2 px-3 font-medium">操作用户</th>
                    <th className="py-2 px-3 font-medium">埋点事件名</th>
                    <th className="py-2 px-3 font-medium">关联任务ID</th>
                    <th className="py-2 px-3 font-medium">关键属性明细</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono text-[11px] tabular-nums">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-2 px-3 whitespace-nowrap text-gray-600">{log.time}</td>
                      <td className="py-2 px-3 whitespace-nowrap text-gray-800">{log.user}</td>
                      <td className="py-2 px-3 whitespace-nowrap text-[#0091ff] font-semibold">
                        {log.event}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap text-gray-800">{log.taskId}</td>
                      <td className="py-2 px-3 font-sans text-gray-700">{log.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="px-4 py-1.5 border border-gray-300 bg-white text-xs text-gray-700 rounded-xs cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
