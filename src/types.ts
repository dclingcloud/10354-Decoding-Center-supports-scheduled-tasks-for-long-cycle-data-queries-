export type UserRole = 'admin' | 'operator';

export type MatchDirection = 'both' | 'src' | 'dst';

export type TimePreset = '6h' | '24h' | '7d' | '30d' | 'custom';

export type FilterMode = 'quick' | 'l2' | 'advanced';

export type ProtocolType = '全部' | 'TCP' | 'UDP' | 'ICMP' | '其他';

export interface QuickFilterRow {
  id: string;
  srcIp: string;
  srcPort: string;
  dstIp: string;
  dstPort: string;
  protocol: ProtocolType;
}

export interface NetworkInterfaceOption {
  id: string;
  name: string;
  code: string;
  category: 'group' | 'interface'; // 'group' = 接口分析组, 'interface' = 接口
  bandwidth: string;
  lineType: string;
  baseRpm: number; // baseline records per minute in thousands
  allowedRoles: UserRole[];
}

export interface ParsedIpToken {
  raw: string;
  index: number;
  valid: boolean;
  type?: 'single' | 'cidr' | 'range';
  expandedIps: string[];
  expandedCount: number;
  errorMsg?: string;
}

export interface BatchIpParseResult {
  tokens: ParsedIpToken[];
  validUniqueIps: string[];
  totalExpandedUniqueCount: number;
  duplicateCount: number;
  invalidTokens: ParsedIpToken[];
  isOverLimit: boolean;
}

export interface FilterRowValidationError {
  rowId: string;
  rowIndex: number;
  field: 'srcIp' | 'srcPort' | 'dstIp' | 'dstPort';
  fieldLabel: string;
  message: string;
}

export type TaskStatus =
  | 'queued'
  | 'running'
  | 'generating'
  | 'completed'
  | 'completed_truncated'
  | 'completed_empty'
  | 'failed'
  | 'cancelled'
  | 'expired';

export type SimulationOutcome =
  | 'normal'
  | 'truncated'
  | 'empty'
  | 'timeout_fail'
  | 'ck_unavailable'
  | 'disk_full'
  | 'queue_busy';

export interface IpPairRecord {
  timeBucket: string;
  interfaceName: string;
  srcIp: string;
  srcPort: number;
  dstIp: string;
  dstPort: number;
  protocol: string;
  packets: number;
  bytes: number;
  matchSource: '批量IP命中' | '过滤条件命中' | '共同命中(已去重)';
}

export interface QueryTask {
  id: string;
  creator: UserRole;
  creatorName: string;
  interfaceId: string;
  interfaceName: string;
  timePreset: TimePreset;
  timePresetLabel: string;
  frozenStartTime: string;
  frozenEndTime: string;
  spanHours: number;
  totalShards: number;
  completedShards: number;
  currentShardDate?: string;
  batchIps: string[];
  batchIpRawInput: string;
  matchDirection: MatchDirection;
  filterMode: FilterMode;
  filterRows: QuickFilterRow[];
  activeFilterCount: number;
  l2Protocol?: string;
  l2Vlan?: string;
  l2Mac?: string;
  advancedExpr?: string;
  submitTime: string;
  finishTime?: string;
  durationSec?: number;
  status: TaskStatus;
  progress: number;
  resultRows?: number;
  fileSize?: string;
  ttlRemainingDays: number;
  tokenExpired?: boolean;
  failureReason?: string;
  autoRetried?: boolean;
  retryFromTaskId?: string;
  queuePosition?: number;
  estimatedWaitMin?: number;
  sampleRecords: IpPairRecord[];
  simOutcome: SimulationOutcome;
}

export interface AuditLogItem {
  id: string;
  time: string;
  user: string;
  event: 'query_submit' | 'query_progress' | 'query_finish' | 'query_fail' | 'result_download' | 'task_cancel' | 'task_delete';
  taskId: string;
  detail: string;
}
