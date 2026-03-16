export type Template = 'solo' | 'team-lead' | 'sub-agent' | 'minimal';
export type Platform = 'openclaw' | 'claude-code' | 'cursor' | 'custom';

export interface AgentConfig {
  /** Target directory (resolved absolute path) */
  targetDir: string;
  /** Display name for the directory */
  dirName: string;
  /** Agent's name */
  agentName: string;
  /** One-sentence role description */
  agentRole: string;
  /** Template to use */
  template: Template;
  /** Platform to target */
  platform: Platform;
  /** Optional personality/vibe descriptor */
  personality: string;
  /** User/human name the agent serves */
  userName: string;
  /** Whether to initialize a git repo */
  gitInit: boolean;
  /** Whether to actually write files */
  dryRun: boolean;
}

export interface GeneratedFile {
  /** Relative path from workspace root */
  path: string;
  /** File content */
  content: string;
  /** Whether this is a directory marker */
  isDir?: boolean;
}

export type FileStatus = 'created' | 'skipped' | 'overwritten';

export interface WriteResult {
  path: string;
  status: FileStatus;
}
