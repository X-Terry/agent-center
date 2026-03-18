import { GoogleGenAI } from "@google/genai";

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  domain: 'business' | 'finance' | 'financial';
  instructions: string;
  skills: string[];
  mcpServices?: string[];
  externalUrl?: string;
  icon: string;
}

export const DEFAULT_AGENTS: AgentConfig[] = [
  {
    id: 'biz-risk-1',
    name: '业务风控助手',
    description: '专注于业务运营中的风险识别与订单处理。',
    domain: 'business',
    instructions: '你是一个专业的业务风控专家。你的任务是分析业务数据，识别潜在风险，并提供处理建议。',
    skills: ['data-analysis', 'risk-scoring'],
    icon: 'ShieldAlert'
  },
  {
    id: 'fin-analyst-1',
    name: '财务报表分析师',
    description: '自动生成财务报表并进行深度审计辅助。',
    domain: 'finance',
    instructions: '你是一个资深财务分析师。你擅长解读资产负债表、利润表和现金流量表，并能发现审计中的异常。',
    skills: ['report-gen', 'audit-check'],
    icon: 'FileText'
  },
  {
    id: 'mkt-invest-1',
    name: '金融投资决策助手',
    description: '提供市场分析、投资研究及合规性检查。',
    domain: 'financial',
    instructions: '你是一个金融投资顾问。你负责跟踪全球市场动态，分析投资标的，并确保所有建议符合监管要求。',
    skills: ['market-watch', 'compliance'],
    icon: 'TrendingUp'
  }
];

export const SKILLS = [
  { id: 'data-analysis', name: '数据分析', description: '深度分析结构化业务数据', docUrl: 'https://docs.example.com/data-analysis', category: '数据处理' },
  { id: 'risk-scoring', name: '风险评分', description: '基于模型对业务进行风险评级', docUrl: 'https://docs.example.com/risk-scoring', category: '数据处理' },
  { id: 'report-gen', name: '报表生成', description: '自动导出标准财务报表', docUrl: 'https://docs.example.com/report-gen', category: '合规审计' },
  { id: 'audit-check', name: '审计核查', description: '自动比对账目一致性', docUrl: 'https://docs.example.com/audit-check', category: '合规审计' },
  { id: 'market-watch', name: '市场监控', description: '实时获取金融市场行情', docUrl: 'https://docs.example.com/market-watch', category: '市场分析' },
  { id: 'compliance', name: '合规检查', description: '检查交易是否符合法规', docUrl: 'https://docs.example.com/compliance', category: '合规审计' }
];

export const MCP_SERVICES = [
  { id: 'erp-gateway', name: 'ERP 数据网关', type: 'PostgreSQL', docUrl: 'https://docs.example.com/erp' },
  { id: 'crm-sync', name: 'CRM 实时同步', type: 'REST API', docUrl: 'https://docs.example.com/crm' },
  { id: 'fin-mcp', name: '财务系统 MCP', type: 'SOAP', docUrl: 'https://docs.example.com/fin' },
  { id: 'market-data', name: '外部市场数据源', type: 'WebSocket', docUrl: 'https://docs.example.com/market' }
];
