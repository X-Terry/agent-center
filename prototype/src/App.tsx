/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutGrid, 
  List,
  Settings, 
  Cpu, 
  MessageSquare, 
  ChevronRight, 
  ChevronLeft,
  Menu,
  ShieldAlert, 
  FileText, 
  TrendingUp,
  Search,
  Plus,
  Send,
  User,
  Bot,
  Zap,
  Globe,
  Database,
  CheckCircle2,
  XCircle,
  ArrowUp,
  LogOut,
  Trash2,
  SeparatorHorizontal,
  History,
  Shield,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { AgentConfig, DEFAULT_AGENTS, SKILLS, MCP_SERVICES } from './constants';
import { Message } from './types';

// Initialize Gemini
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function App() {
  const [activeTab, setActiveTab] = useState<'plaza' | 'studio' | 'capabilities' | 'admin'>('plaza');
  const [agents, setAgents] = useState<AgentConfig[]>(DEFAULT_AGENTS);
  const [skills, setSkills] = useState(SKILLS);
  const [mcpServices, setMcpServices] = useState(MCP_SERVICES);
  const [selectedAgent, setSelectedAgent] = useState<AgentConfig | null>(null);
  const [historyAgents, setHistoryAgents] = useState<AgentConfig[]>(DEFAULT_AGENTS.slice(0, 3));
  const [chatHistories, setChatHistories] = useState<Record<string, Message[]>>({});
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [skillFilter, setSkillFilter] = useState('全部类别');
  const [mcpFilter, setMcpFilter] = useState('全部类型');
  const [plazaViewMode, setPlazaViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [isAddSkillModalOpen, setIsAddSkillModalOpen] = useState(false);
  const [isNewSkillModalOpen, setIsNewSkillModalOpen] = useState(false);
  const [isNewMcpModalOpen, setIsNewMcpModalOpen] = useState(false);
  const [isNewModelModalOpen, setIsNewModelModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<any | null>(null);
  const [editingMcp, setEditingMcp] = useState<any | null>(null);
  const [editingModel, setEditingModel] = useState<any | null>(null);
  const [newSkillForm, setNewSkillForm] = useState({ name: '', description: '', category: '数据处理', docUrl: '', aiPrompt: '' });
  const [newMcpForm, setNewMcpForm] = useState({ name: '', type: 'RestApi', description: '', docUrl: '' });
  const [newModelForm, setNewModelForm] = useState({ name: '', protocol: 'OpenAI', baseUrl: '', apiKey: '' });
  const [models, setModels] = useState([
    { id: 'model-1', name: 'GPT-4 Turbo', protocol: 'OpenAI', baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-***' },
    { id: 'model-2', name: 'Llama 3 70B', protocol: 'vLLM', baseUrl: 'http://localhost:8000/v1', apiKey: '' },
  ]);
  const [skillForm, setSkillForm] = useState<{ skills: string[], mcpServices: string[] }>({
    skills: [],
    mcpServices: []
  });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [creationMode, setCreationMode] = useState<'native' | 'external'>('native');
  const [newAgentForm, setNewAgentForm] = useState<Partial<AgentConfig>>({
    name: '',
    description: '',
    domain: 'business',
    instructions: '你是一个专业的业务助手。',
    skills: [],
    mcpServices: [],
    externalUrl: '',
    icon: 'Bot'
  });
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleUpdateAgentSkills = async () => {
    if (!selectedAgent) return;

    const updatedAgent: AgentConfig = {
      ...selectedAgent,
      skills: skillForm.skills,
      mcpServices: skillForm.mcpServices
    };

    await fetch(`/api/agents/${selectedAgent.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedAgent)
    });

    setAgents(prev => prev.map(a => a.id === selectedAgent.id ? updatedAgent : a));
    setSelectedAgent(updatedAgent);
    setIsAddSkillModalOpen(false);
  };

  const handleCreateSkill = () => {
    if (!newSkillForm.name) return;
    if (editingSkill) {
      setSkills(prev => prev.map(s => s.id === editingSkill.id ? { ...s, ...newSkillForm } : s));
      setEditingSkill(null);
    } else {
      const newSkill = {
        id: `skill-${Date.now()}`,
        name: newSkillForm.name,
        description: newSkillForm.description,
        category: newSkillForm.category,
        docUrl: newSkillForm.docUrl,
        aiPrompt: newSkillForm.aiPrompt
      };
      setSkills(prev => [...prev, newSkill]);
    }
    setIsNewSkillModalOpen(false);
    setNewSkillForm({ name: '', description: '', category: '数据处理', docUrl: '', aiPrompt: '' });
  };

  const handleCreateMcp = () => {
    if (!newMcpForm.name) return;
    if (editingMcp) {
      setMcpServices(prev => prev.map(m => m.id === editingMcp.id ? { ...m, ...newMcpForm } : m));
      setEditingMcp(null);
    } else {
      const newMcp = {
        id: `mcp-${Date.now()}`,
        name: newMcpForm.name,
        type: newMcpForm.type,
        description: newMcpForm.description,
        docUrl: newMcpForm.docUrl,
        status: 'online',
        lastSync: '刚刚',
        usage: '0%'
      };
      setMcpServices(prev => [...prev, newMcp]);
    }
    setIsNewMcpModalOpen(false);
    setNewMcpForm({ name: '', type: 'RestApi', description: '', docUrl: '' });
  };

  const handleCreateModel = () => {
    if (!newModelForm.name) return;
    if (editingModel) {
      setModels(prev => prev.map(m => m.id === editingModel.id ? { ...m, ...newModelForm } : m));
      setEditingModel(null);
    } else {
      const newModel = {
        id: `model-${Date.now()}`,
        name: newModelForm.name,
        protocol: newModelForm.protocol,
        baseUrl: newModelForm.baseUrl,
        apiKey: newModelForm.apiKey
      };
      setModels(prev => [...prev, newModel]);
    }
    setIsNewModelModalOpen(false);
    setNewModelForm({ name: '', protocol: 'OpenAI', baseUrl: '', apiKey: '' });
  };

  const handleCreateAgent = async () => {
    if (!newAgentForm.name) return;

    const newAgent: AgentConfig = {
      id: `custom-${Date.now()}`,
      name: newAgentForm.name || '新智能体',
      description: newAgentForm.description || '',
      domain: (newAgentForm.domain as any) || 'business',
      instructions: newAgentForm.instructions || '你是一个专业的业务助手。',
      skills: newAgentForm.skills || [],
      mcpServices: newAgentForm.mcpServices || [],
      externalUrl: creationMode === 'external' ? newAgentForm.externalUrl : undefined,
      icon: 'Bot'
    };

    await fetch('/api/agents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAgent)
    });

    setAgents(prev => [...prev, newAgent]);
    setIsCreateModalOpen(false);
    setCreationMode('native');
    setNewAgentForm({
      name: '',
      description: '',
      domain: 'business',
      instructions: '你是一个专业的业务助手。',
      skills: [],
      mcpServices: [],
      externalUrl: '',
      icon: 'Bot'
    });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (activeTab === 'plaza') {
      setShowScrollTop(e.currentTarget.scrollTop > 300);
    } else {
      setShowScrollTop(false);
    }
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab !== 'plaza') {
      setShowScrollTop(false);
    }
  }, [activeTab]);

  // Fetch agents from backend
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await fetch('/api/agents');
        if (res.ok) {
          const data = await res.json();
          if (data.length > 0) {
            setAgents(data);
          } else {
            // Seed initial data if empty
            for (const agent of DEFAULT_AGENTS) {
              await fetch('/api/agents', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(agent)
              });
            }
            setAgents(DEFAULT_AGENTS);
          }
        }
      } catch (err) {
        console.error("Failed to fetch agents:", err);
      }
    };
    fetchAgents();
  }, []);

  // Fetch messages when agent is selected
  useEffect(() => {
    if (selectedAgent) {
      const fetchMessages = async () => {
        try {
          const res = await fetch(`/api/messages/${selectedAgent.id}`);
          if (res.ok) {
            const data = await res.json();
            setChatMessages(data);
          }
        } catch (err) {
          console.error("Failed to fetch messages:", err);
        }
      };
      fetchMessages();
    }
  }, [selectedAgent]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = async () => {
    if (!input.trim() || !selectedAgent) return;

    const userMsg: Message = { role: 'user', text: input, timestamp: Date.now() };
    
    // Save user message to backend
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...userMsg, agent_id: selectedAgent.id })
    });

    setChatMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const result = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: input }] }],
        config: {
          systemInstruction: selectedAgent.instructions
        }
      });

      const modelMsg: Message = { 
        role: 'model', 
        text: result.text || '抱歉，我无法处理该请求。', 
        timestamp: Date.now() 
      };

      // Save model message to backend
      await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...modelMsg, agent_id: selectedAgent.id })
      });

      setChatMessages(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      setChatMessages(prev => [...prev, { 
        role: 'model', 
        text: '连接AI服务时出错，请检查网络或API配置。', 
        timestamp: Date.now() 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAddDivider = async () => {
    if (!selectedAgent) return;
    const dividerMsg: Message = { role: 'divider', text: '---', timestamp: Date.now() };
    
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...dividerMsg, agent_id: selectedAgent.id })
    });
    
    setChatMessages(prev => [...prev, dividerMsg]);
  };

  const handleClearHistory = async () => {
    if (!selectedAgent) return;
    setIsClearModalOpen(true);
  };

  const confirmClearHistory = async () => {
    if (!selectedAgent) return;
    
    try {
      await fetch(`/api/messages/${selectedAgent.id}`, {
        method: 'DELETE'
      });
      setChatMessages([]);
      setIsClearModalOpen(false);
    } catch (err) {
      console.error("Failed to clear history:", err);
    }
  };

  const renderIcon = (iconName: string, className?: string) => {
    switch (iconName) {
      case 'ShieldAlert': return <ShieldAlert className={className} />;
      case 'FileText': return <FileText className={className} />;
      case 'TrendingUp': return <TrendingUp className={className} />;
      default: return <Bot className={className} />;
    }
  };

  return (
    <div className="flex h-screen bg-transparent text-white font-sans overflow-hidden relative">
      <div className="liquid-bg">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarCollapsed ? 80 : 256 }}
        className="glass-panel border-r border-white/10 flex flex-col z-20 relative"
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          {!isSidebarCollapsed && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 ai-gradient-text font-bold text-xl overflow-hidden whitespace-nowrap"
            >
              <Cpu size={24} className="flex-shrink-0" />
              <span className="tracking-tighter">AI ENTERPRISE</span>
            </motion.div>
          )}
          {isSidebarCollapsed && (
            <div className="flex items-center justify-center w-full">
              <Cpu size={24} className="text-[#00D1FF]" />
            </div>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {[
            { id: 'plaza', icon: LayoutGrid, label: '智能体广场' },
            { id: 'studio', icon: Bot, label: '智能体工作室' },
            { id: 'capabilities', icon: Zap, label: '能力中心' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group relative ${
                activeTab === item.id 
                  ? 'bg-white/10 text-[#00D1FF] shadow-inner' 
                  : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon size={20} className={`flex-shrink-0 ${activeTab === item.id ? 'text-[#00D1FF]' : 'group-hover:text-white'}`} />
              {!isSidebarCollapsed && (
                <motion.span 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="font-bold text-sm whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              )}
              {isSidebarCollapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 relative">
          <AnimatePresence>
            {isUserMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsUserMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, x: -20, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -20, scale: 0.95 }}
                  className="absolute bottom-full left-4 mb-4 w-64 glass-panel rounded-2xl border border-white/10 shadow-2xl z-50 overflow-hidden"
                >
                  <div className="p-4 border-b border-white/10 bg-white/5">
                    <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">个人中心</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00D1FF] to-[#FF2E63] flex items-center justify-center text-white font-bold">
                        JD
                      </div>
                      <div>
                        <p className="text-sm font-bold">John Doe</p>
                        <p className="text-[10px] text-white/40">x80905949@gmail.com</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-2">
                    <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                      <User size={18} className="text-[#00D1FF]" />
                      <span>账号信息</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                      <Camera size={18} className="text-[#00D1FF]" />
                      <span>修改头像</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                      <Shield size={18} className="text-[#00D1FF]" />
                      <span>账号安全</span>
                    </button>
                    <div className="h-px bg-white/10 my-2 mx-2" />
                    <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                      <Settings size={18} className="text-[#00D1FF]" />
                      <span>基础设置</span>
                    </button>
                    <button 
                      onClick={() => {
                        setActiveTab('admin');
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                    >
                      <Shield size={18} className="text-[#00D1FF]" />
                      <span>后台管理</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-400/5 rounded-xl transition-all">
                      <LogOut size={18} />
                      <span>退出登录</span>
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <button 
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className={`w-full flex items-center gap-3 p-1.5 rounded-xl transition-all group relative border border-transparent hover:border-white/10 ${isUserMenuOpen ? 'bg-white/10 border-white/10' : 'hover:bg-white/5'}`}
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00D1FF] to-[#FF2E63] flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform flex-shrink-0">
              JD
            </div>
            {!isSidebarCollapsed && (
              <div className="text-left flex-1 overflow-hidden">
                <p className="text-xs font-bold text-white truncate">John Doe</p>
                <p className="text-[10px] text-white/40 truncate">高级开发者</p>
              </div>
            )}
            {!isSidebarCollapsed && (
              <Settings size={16} className={`text-white/20 group-hover:text-[#00D1FF] transition-colors ${isUserMenuOpen ? 'text-[#00D1FF]' : ''}`} />
            )}
            {isSidebarCollapsed && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                个人设置
              </div>
            )}
          </button>
        </div>
        {/* Floating Collapse Button */}
        <button
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-10 bg-[#00D1FF] text-[#0A0F1E] rounded-r-lg flex items-center justify-center shadow-lg shadow-blue-500/20 hover:w-8 transition-all z-50 group border border-white/10 border-l-0"
          title={isSidebarCollapsed ? "展开菜单" : "收起菜单"}
        >
          {isSidebarCollapsed ? (
            <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
          ) : (
            <ChevronLeft size={12} className="group-hover:-translate-x-0.5 transition-transform" />
          )}
        </button>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col relative">
        <header className="h-16 glass-panel border-b border-white/10 flex items-center justify-between px-8 z-10">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold">
              {activeTab === 'plaza' && '智能体广场'}
              {activeTab === 'studio' && '智能体工作室'}
              {activeTab === 'capabilities' && '能力中心'}
            </h2>
          </div>
        </header>

        <div 
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-8 relative"
        >
          <AnimatePresence mode="wait">
            {activeTab === 'plaza' && (
              <motion.div 
                key="plaza"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                {/* Search Bar Section */}
                <div className="flex flex-col items-center justify-center space-y-6 py-4">
                  <div className="relative w-full max-w-md group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-[#00D1FF] transition-colors" size={18} />
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索智能体、技能或服务..." 
                      className="w-full pl-12 pr-6 py-2.5 bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-full text-sm focus:ring-2 focus:ring-[#00D1FF] focus:border-transparent outline-none text-white transition-all shadow-xl placeholder:text-white/20"
                    />
                  </div>
                </div>

                {/* Domain Sections */}
                <div className="space-y-12">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold flex items-center gap-3">
                        <LayoutGrid size={24} className="text-[#00D1FF]" />
                        智能体广场 (Agent Plaza)
                      </h3>
                      <p className="text-sm text-white/40 mt-1">探索并使用预置的行业专家智能体，提升业务效率</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                        <button 
                          onClick={() => setPlazaViewMode('grid')}
                          className={`p-2 rounded-lg transition-all ${plazaViewMode === 'grid' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white'}`}
                        >
                          <LayoutGrid size={18} />
                        </button>
                        <button 
                          onClick={() => setPlazaViewMode('list')}
                          className={`p-2 rounded-lg transition-all ${plazaViewMode === 'list' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white'}`}
                        >
                          <List size={18} />
                        </button>
                      </div>
                      <button 
                        onClick={() => setIsCreateModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-[#00D1FF] text-[#0A0F1E] font-bold rounded-xl hover:bg-[#00B8E6] transition-all shadow-lg shadow-blue-500/20"
                      >
                        <Plus size={18} />
                        新建智能体
                      </button>
                    </div>
                  </div>

                  {['business', 'finance', 'financial'].map(domain => {
                    const domainAgents = agents.filter(a => 
                      a.domain === domain && 
                      (a.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       a.description.toLowerCase().includes(searchQuery.toLowerCase()))
                    );
                    if (domainAgents.length === 0) return null;

                    return (
                      <section key={domain} className="space-y-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-1 h-6 rounded-full ${
                            domain === 'business' ? 'bg-blue-500' :
                            domain === 'finance' ? 'bg-emerald-500' :
                            'bg-purple-500'
                          }`} />
                          <h4 className="text-lg font-bold">
                            {domain === 'business' && '业务域 (Operations)'}
                            {domain === 'finance' && '财务域 (Finance)'}
                            {domain === 'financial' && '金融域 (Investment)'}
                            <span className="ml-3 text-xs font-normal text-white/20 uppercase tracking-widest">
                              {domainAgents.length} Agents
                            </span>
                          </h4>
                        </div>

                        {plazaViewMode === 'grid' ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {domainAgents.map(agent => (
                              <motion.div 
                                key={agent.id}
                                whileHover={{ y: -5, scale: 1.02 }}
                                className="glass-card p-6 rounded-3xl cursor-pointer group border border-white/5 hover:border-[#00D1FF]/30 transition-all duration-300"
                                onClick={() => {
                                  setSelectedAgent(agent);
                                  if (!historyAgents.find(a => a.id === agent.id)) {
                                    setHistoryAgents(prev => [agent, ...prev]);
                                  }
                                  setActiveTab('studio');
                                }}
                              >
                                <div className="flex items-start justify-between mb-6">
                                  <div className="p-4 bg-white/5 text-[#00D1FF] rounded-2xl group-hover:bg-[#00D1FF] group-hover:text-[#0A0F1E] transition-all duration-500 shadow-inner">
                                    {renderIcon(agent.icon, "w-8 h-8")}
                                  </div>
                                  <button className="text-white/10 group-hover:text-[#00D1FF] transition-colors">
                                    <Plus size={20} />
                                  </button>
                                </div>
                                <h4 className="text-xl font-bold mb-3 group-hover:text-[#00D1FF] transition-colors">{agent.name}</h4>
                                <p className="text-sm text-white/40 line-clamp-2 mb-6 leading-relaxed">
                                  {agent.description}
                                </p>
                                <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5">
                                  {agent.skills.map(skillId => (
                                    <span key={skillId} className="text-[10px] font-bold px-2.5 py-1 bg-white/5 text-white/40 rounded-lg border border-white/5 group-hover:border-white/10 transition-colors uppercase tracking-widest">
                                      {SKILLS.find(s => s.id === skillId)?.name}
                                    </span>
                                  ))}
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {domainAgents.map(agent => (
                              <motion.div 
                                key={agent.id}
                                whileHover={{ x: 10 }}
                                className="glass-card p-4 rounded-2xl cursor-pointer group border border-white/5 hover:border-[#00D1FF]/30 flex items-center gap-6 transition-all duration-300"
                                onClick={() => {
                                  setSelectedAgent(agent);
                                  if (!historyAgents.find(a => a.id === agent.id)) {
                                    setHistoryAgents(prev => [agent, ...prev]);
                                  }
                                  setActiveTab('studio');
                                }}
                              >
                                <div className="p-3 bg-white/5 text-[#00D1FF] rounded-xl group-hover:bg-[#00D1FF] group-hover:text-[#0A0F1E] transition-all duration-300">
                                  {renderIcon(agent.icon, "w-6 h-6")}
                                </div>
                                <div className="flex-1">
                                  <h4 className="text-base font-bold group-hover:text-[#00D1FF] transition-colors">{agent.name}</h4>
                                </div>
                                <button className="p-2 bg-white/5 text-white/20 rounded-lg group-hover:bg-[#00D1FF] group-hover:text-[#0A0F1E] transition-all">
                                  <ChevronRight size={16} />
                                </button>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {activeTab === 'studio' && (
              <motion.div 
                key="studio"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="h-full flex gap-6"
              >
                {/* Secondary Sidebar for Historical Agents */}
                <div className="w-16 flex flex-col gap-4 py-4 items-center glass-panel rounded-2xl border border-white/10">
                  <div className="p-2 text-white/20">
                    <History size={20} />
                  </div>
                  <div className="flex-1 overflow-y-auto overflow-x-hidden w-full flex flex-col items-center gap-4 px-2 custom-scrollbar">
                    {historyAgents.map(agent => (
                      <button
                        key={agent.id}
                        onClick={() => setSelectedAgent(agent)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all relative group ${
                          selectedAgent?.id === agent.id 
                            ? 'bg-[#00D1FF] text-[#0A0F1E] shadow-lg shadow-blue-500/20' 
                            : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {renderIcon(agent.icon, "w-5 h-5")}
                        <div className="absolute left-full ml-3 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                          {agent.name}
                        </div>
                      </button>
                    ))}
                  </div>
                  <button 
                    onClick={() => setActiveTab('plaza')}
                    className="w-10 h-10 rounded-xl bg-white/5 text-white/40 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all"
                  >
                    <Plus size={20} />
                  </button>
                </div>

                {/* Chat Area */}
                <div className="flex-1 glass-panel rounded-2xl flex flex-col overflow-hidden">
                  {selectedAgent ? (
                    <>
                      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white/10 text-[#00D1FF] rounded-lg">
                            {renderIcon(selectedAgent.icon, "w-5 h-5")}
                          </div>
                          <div>
                            <h3 className="font-bold text-sm">{selectedAgent.name}</h3>
                            <p className="text-[10px] text-white/40 uppercase tracking-widest">Active • Latency ~1.2s</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={handleAddDivider}
                            title="添加分割线"
                            className="p-2 text-white/60 hover:bg-white/5 rounded-lg transition-all group relative"
                          >
                            <SeparatorHorizontal size={16} />
                            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
                              添加分割线
                            </div>
                          </button>
                          <button 
                            onClick={handleClearHistory}
                            title="清空历史对话"
                            className="p-2 text-white/60 hover:bg-red-500/10 hover:text-red-400 rounded-lg transition-all group relative"
                          >
                            <Trash2 size={16} />
                            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
                              清空历史对话
                            </div>
                          </button>
                          <button 
                            onClick={() => setShowConfig(!showConfig)}
                            className={`p-2 rounded-lg transition-all group relative ${showConfig ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/60 hover:bg-white/5'}`}
                          >
                            <Settings size={16} />
                            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
                              配置选项
                            </div>
                          </button>
                        </div>
                      </div>

                      <div className={`flex-1 overflow-hidden ${selectedAgent.externalUrl ? 'p-0' : 'overflow-y-auto p-6 space-y-6'}`}>
                        {selectedAgent.externalUrl ? (
                          <div className="w-full h-full bg-black/20">
                            <iframe 
                              src={selectedAgent.externalUrl}
                              className="w-full h-full border-none"
                              title={selectedAgent.name}
                              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        ) : (
                          <>
                            {chatMessages.length === 0 && (
                              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-30">
                                <div className="p-4 bg-white/5 rounded-full">
                                  <Bot size={48} className="text-white/40" />
                                </div>
                                <div>
                                  <p className="font-bold">开始与 {selectedAgent.name} 对话</p>
                                  <p className="text-xs">您可以询问业务风险、财务分析或投资建议</p>
                                </div>
                              </div>
                            )}
                            {chatMessages.map((msg, idx) => {
                              if (msg.role === 'divider') {
                                return (
                                  <div key={idx} className="flex items-center gap-4 py-4">
                                    <div className="h-px flex-1 bg-white/10" />
                                    <span className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em]">新对话开始</span>
                                    <div className="h-px flex-1 bg-white/10" />
                                  </div>
                                );
                              }
                              return (
                                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                  <div className={`max-w-[80%] flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-[#00D1FF]' : 'bg-white/10'}`}>
                                      {msg.role === 'user' ? <User size={16} className="text-[#0A0F1E]" /> : <Bot size={16} className="text-[#00D1FF]" />}
                                    </div>
                                    <div className={`p-4 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-[#00D1FF] text-[#0A0F1E] rounded-tr-none font-medium' : 'bg-white/5 text-white rounded-tl-none border border-white/5'}`}>
                                      {msg.text}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            {isTyping && (
                              <div className="flex justify-start">
                                <div className="flex gap-3">
                                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                                    <Bot size={16} className="text-[#00D1FF]" />
                                  </div>
                                  <div className="p-4 bg-white/5 rounded-2xl rounded-tl-none flex gap-1 border border-white/5">
                                    <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                                    <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                                    <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-white/40 rounded-full" />
                                  </div>
                                </div>
                              </div>
                            )}
                            <div ref={chatEndRef} />
                          </>
                        )}
                      </div>

                      {!selectedAgent.externalUrl && (
                        <div className="p-4 border-t border-white/10">
                          <div className="relative">
                            <textarea 
                              value={input}
                              onChange={(e) => setInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSendMessage();
                                }
                              }}
                              placeholder="输入消息..." 
                              className="w-full p-4 pr-12 bg-white/5 border border-white/10 rounded-xl text-sm focus:ring-2 focus:ring-[#00D1FF] outline-none resize-none min-h-[50px] max-h-[150px] text-white"
                              rows={1}
                            />
                            <button 
                              onClick={handleSendMessage}
                              disabled={!input.trim() || isTyping}
                              className="absolute right-3 bottom-3 p-2 bg-[#00D1FF] text-[#0A0F1E] rounded-lg hover:bg-[#00B8E6] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-500/20"
                            >
                              <Send size={16} />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
                      <div className="p-6 bg-white/5 rounded-full text-[#00D1FF]">
                        <LayoutGrid size={48} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">请先选择一个智能体</h3>
                        <p className="text-white/40 max-w-md mt-2">
                          前往智能体广场选择一个预置智能体，或者创建一个新的智能体开始对话。
                        </p>
                        <button 
                          onClick={() => setActiveTab('plaza')}
                          className="mt-6 px-6 py-2 bg-[#00D1FF] text-[#0A0F1E] rounded-full font-bold hover:bg-[#00B8E6] transition-all shadow-lg shadow-blue-500/20"
                        >
                          前往广场
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Config Panel */}
                <AnimatePresence>
                  {showConfig && (
                    <motion.div 
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: 320, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      className="glass-panel rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className="p-6 overflow-y-auto flex-1">
                        <h3 className="font-bold mb-6 flex items-center gap-2">
                          <Settings size={18} className="text-[#00D1FF]" />
                          配置详情
                        </h3>
                        
                        {selectedAgent ? (
                          <div className="space-y-6">
                            <div>
                              <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider">智能体名称</label>
                              <input 
                                type="text" 
                                value={selectedAgent.name} 
                                readOnly
                                className="w-full mt-1 p-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider">系统指令 (System Prompt)</label>
                              <textarea 
                                value={selectedAgent.instructions} 
                                readOnly
                                className="w-full mt-1 p-2 bg-white/5 border border-white/10 rounded-lg text-xs h-32 resize-none text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider">已安装技能</label>
                              <div className="mt-2 space-y-2">
                                {selectedAgent.skills.map(skillId => {
                                  const skill = SKILLS.find(s => s.id === skillId);
                                  return (
                                    <div key={skillId} className="flex items-center justify-between p-2 bg-white/5 rounded-lg border border-white/5">
                                      <span className="text-xs font-medium">{skill?.name}</span>
                                      <CheckCircle2 size={14} className="text-[#10B981]" />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider">已连接 MCP 服务</label>
                              <div className="mt-2 space-y-2">
                                {(selectedAgent.mcpServices || []).map(mcpId => {
                                  const mcp = MCP_SERVICES.find(m => m.id === mcpId);
                                  return (
                                    <div key={mcpId} className="flex items-center justify-between p-2 bg-white/5 rounded-lg border border-white/5">
                                      <div className="flex flex-col">
                                        <span className="text-xs font-medium">{mcp?.name}</span>
                                        <span className="text-[8px] text-white/40 uppercase">{mcp?.type}</span>
                                      </div>
                                      <Globe size={14} className="text-[#8B5CF6]" />
                                    </div>
                                  );
                                })}
                                {(selectedAgent.mcpServices || []).length === 0 && (
                                  <div className="text-[10px] text-white/20 italic py-2">未连接任何 MCP 服务</div>
                                )}
                              </div>
                            </div>

                            <button 
                              onClick={() => {
                                setSkillForm({
                                  skills: [...selectedAgent.skills],
                                  mcpServices: [...(selectedAgent.mcpServices || [])]
                                });
                                setIsAddSkillModalOpen(true);
                              }}
                              className="w-full py-2 border-2 border-dashed border-white/10 text-white/40 rounded-xl text-xs hover:border-[#00D1FF] hover:text-[#00D1FF] transition-all flex items-center justify-center gap-2"
                            >
                              <Plus size={14} />
                              添加新技能或工具
                            </button>
                          </div>
                        ) : (
                          <div className="text-center py-12 opacity-30">
                            <Settings size={48} className="mx-auto mb-4" />
                            <p className="text-sm">暂无配置</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {activeTab === 'capabilities' && (
              <motion.div 
                key="capabilities"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full"
              >
                {/* Left Column: Skills Library */}
                <div className="lg:col-span-7 flex flex-col space-y-6 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold flex items-center gap-2">
                        <Zap size={20} className="text-[#F59E0B]" />
                        技能库 (Skills Library)
                      </h3>
                      <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest">Atomic capabilities for agents</p>
                    </div>
                    <div className="flex gap-2">
                      <select 
                        value={skillFilter}
                        onChange={(e) => setSkillFilter(e.target.value)}
                        className="text-xs bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-[#00D1FF] text-white"
                      >
                        <option value="全部类别" className="bg-[#0A0F1E]">全部类别</option>
                        {[...new Set(skills.map(s => s.category))].filter(Boolean).map(cat => (
                          <option key={cat} value={cat} className="bg-[#0A0F1E]">{cat}</option>
                        ))}
                      </select>
                      <button 
                        onClick={() => {
                          setEditingSkill(null);
                          setNewSkillForm({ name: '', description: '', category: '数据处理', docUrl: '', aiPrompt: '' });
                          setIsNewSkillModalOpen(true);
                        }}
                        className="p-1.5 bg-[#F59E0B] text-white rounded-lg hover:bg-[#D97706] transition-all shadow-lg shadow-orange-500/20"
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                    {skills
                      .filter(s => skillFilter === '全部类别' || s.category === skillFilter)
                      .map(skill => (
                      <div key={skill.id} className="glass-card p-5 rounded-2xl group">
                        <div className="flex items-start gap-4">
                          <div className="p-4 bg-white/5 text-[#F59E0B] rounded-2xl group-hover:scale-110 transition-transform">
                            <Zap size={24} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-base">{skill.name}</h4>
                                {skill.category && (
                                  <span className="text-[10px] px-2 py-0.5 bg-[#F59E0B]/10 text-[#F59E0B] rounded-full font-bold">
                                    {skill.category}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-white/40 mb-4">{skill.description}</p>
                            <div className="flex items-center justify-end">
                              <div className="flex gap-2">
                                {skill.docUrl && (
                                  <a 
                                    href={skill.docUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all flex items-center gap-1"
                                  >
                                    文档
                                  </a>
                                )}
                                {!skill.docUrl && (
                                  <button className="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all">
                                    文档
                                  </button>
                                )}
                                <button className="px-4 py-1.5 text-xs font-bold bg-[#00D1FF] text-[#0A0F1E] rounded-lg hover:bg-[#00B8E6] shadow-lg shadow-blue-500/20 transition-all">
                                  安装技能
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Column: MCP Services */}
                <div className="lg:col-span-5 flex flex-col space-y-6 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold flex items-center gap-2">
                        <Globe size={20} className="text-[#8B5CF6]" />
                        MCP 服务 (Data Connectors)
                      </h3>
                      <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest">Enterprise Data Access Proxy</p>
                    </div>
                    <div className="flex gap-2">
                      <select 
                        value={mcpFilter}
                        onChange={(e) => setMcpFilter(e.target.value)}
                        className="text-xs bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-[#00D1FF] text-white"
                      >
                        <option value="全部类型" className="bg-[#0A0F1E]">全部类型</option>
                        {[...new Set(mcpServices.map(m => m.type))].filter(Boolean).map(type => (
                          <option key={type} value={type} className="bg-[#0A0F1E]">{type}</option>
                        ))}
                      </select>
                      <button 
                        onClick={() => setIsNewMcpModalOpen(true)}
                        className="p-1.5 bg-[#8B5CF6] text-white rounded-lg hover:bg-[#7C3AED] transition-all shadow-lg shadow-purple-500/20"
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                    {mcpServices
                      .filter(m => mcpFilter === '全部类型' || m.type === mcpFilter)
                      .map((mcp, idx) => (
                      <div key={mcp.id || idx} className="glass-card p-5 rounded-2xl group">
                        <div className="flex items-start gap-4">
                          <div className={`p-4 bg-white/5 rounded-2xl group-hover:scale-110 transition-transform ${mcp.status === 'online' || !mcp.status ? 'text-[#8B5CF6]' : 'text-white/20'}`}>
                            <Database size={24} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-base">{mcp.name}</h4>
                                {mcp.type && (
                                  <span className="text-[10px] px-2 py-0.5 bg-[#8B5CF6]/10 text-[#8B5CF6] rounded-full font-bold">
                                    {mcp.type}
                                  </span>
                                )}
                                <span className={`w-2 h-2 rounded-full ${(mcp.status === 'online' || !mcp.status) ? 'bg-[#10B981] animate-pulse' : 'bg-[#FF2E63]'}`} />
                              </div>
                              <div className="text-right">
                                <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Load: {mcp.usage || '0%'}</div>
                                <div className="w-24 h-1 bg-white/5 rounded-full mt-1 overflow-hidden">
                                  <div className="h-full bg-[#00D1FF]" style={{ width: mcp.usage || '0%' }} />
                                </div>
                              </div>
                            </div>
                            <p className="text-sm text-white/40 mb-4 flex items-center gap-2">
                              <span className="uppercase tracking-widest text-[10px] opacity-50">Last Sync:</span>
                              {mcp.lastSync || '刚刚'}
                            </p>
                            <div className="flex items-center justify-between">
                              <div className="flex gap-3">
                                <button className="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all uppercase tracking-widest">Config</button>
                                <button className="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all uppercase tracking-widest">Logs</button>
                                {mcp.docUrl && (
                                  <a 
                                    href={mcp.docUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="px-4 py-1.5 text-xs font-bold text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-all uppercase tracking-widest"
                                  >
                                    Docs
                                  </a>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <button className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${(mcp.status === 'online' || !mcp.status) ? 'bg-[#FF2E63]/10 text-[#FF2E63] hover:bg-[#FF2E63]/20' : 'bg-[#10B981]/10 text-[#10B981] hover:bg-[#10B981]/20'}`}>
                                  {(mcp.status === 'online' || !mcp.status) ? 'DISCONNECT' : 'RECONNECT'}
                                </button>
                                <button className="px-4 py-1.5 text-xs font-bold bg-[#00D1FF] text-[#0A0F1E] rounded-lg hover:bg-[#00B8E6] shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest">
                                  Test
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'admin' && (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <Shield size={20} className="text-[#00D1FF]" />
                      后台管理 (Admin Backend)
                    </h3>
                    <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest">Manage Skills and MCP Services</p>
                  </div>
                </div>
                
                <div className="flex-1 overflow-y-auto space-y-8 custom-scrollbar pr-4">
                  {/* Skills Management */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-bold text-[#F59E0B] flex items-center gap-2">
                        <Zap size={18} />
                        技能管理
                      </h4>
                      <button 
                        onClick={() => {
                          setEditingSkill(null);
                          setNewSkillForm({ name: '', description: '', category: '数据处理', docUrl: '', aiPrompt: '' });
                          setIsNewSkillModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#F59E0B]/20 text-[#F59E0B] rounded-lg hover:bg-[#F59E0B]/30 transition-all text-xs font-bold"
                      >
                        + 新增技能
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-white/40">
                            <th className="pb-3 font-medium">名称</th>
                            <th className="pb-3 font-medium">类别</th>
                            <th className="pb-3 font-medium">描述</th>
                            <th className="pb-3 font-medium text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {skills.map(skill => (
                            <tr key={skill.id} className="hover:bg-white/5 transition-colors">
                              <td className="py-3 font-medium">{skill.name}</td>
                              <td className="py-3"><span className="px-2 py-1 bg-white/5 rounded-md text-xs">{skill.category}</span></td>
                              <td className="py-3 text-white/60 truncate max-w-xs">{skill.description}</td>
                              <td className="py-3 text-right">
                                <button 
                                  onClick={() => {
                                    setEditingSkill(skill);
                                    setNewSkillForm({ name: skill.name, description: skill.description, category: skill.category, docUrl: skill.docUrl || '', aiPrompt: skill.aiPrompt || '' });
                                    setIsNewSkillModalOpen(true);
                                  }}
                                  className="text-[#00D1FF] hover:text-blue-400 mr-3 text-xs"
                                >
                                  编辑
                                </button>
                                <button 
                                  onClick={() => setSkills(skills.filter(s => s.id !== skill.id))}
                                  className="text-red-400 hover:text-red-300 text-xs"
                                >
                                  删除
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* MCP Management */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-bold text-[#8B5CF6] flex items-center gap-2">
                        <Globe size={18} />
                        MCP 服务管理
                      </h4>
                      <button 
                        onClick={() => {
                          setEditingMcp(null);
                          setNewMcpForm({ name: '', type: 'RestApi', description: '', docUrl: '' });
                          setIsNewMcpModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#8B5CF6]/20 text-[#8B5CF6] rounded-lg hover:bg-[#8B5CF6]/30 transition-all text-xs font-bold"
                      >
                        + 新增服务
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-white/40">
                            <th className="pb-3 font-medium">名称</th>
                            <th className="pb-3 font-medium">连接类型</th>
                            <th className="pb-3 font-medium">状态</th>
                            <th className="pb-3 font-medium text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {mcpServices.map(mcp => (
                            <tr key={mcp.id} className="hover:bg-white/5 transition-colors">
                              <td className="py-3 font-medium">{mcp.name}</td>
                              <td className="py-3"><span className="px-2 py-1 bg-white/5 rounded-md text-xs">{mcp.type}</span></td>
                              <td className="py-3">
                                <span className={`px-2 py-1 rounded-md text-xs ${mcp.status === 'online' ? 'bg-[#10B981]/20 text-[#10B981]' : 'bg-red-500/20 text-red-400'}`}>
                                  {mcp.status === 'online' ? '在线' : '离线'}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <button 
                                  onClick={() => {
                                    setEditingMcp(mcp);
                                    setNewMcpForm({ name: mcp.name, type: mcp.type, description: mcp.description, docUrl: mcp.docUrl || '' });
                                    setIsNewMcpModalOpen(true);
                                  }}
                                  className="text-[#00D1FF] hover:text-blue-400 mr-3 text-xs"
                                >
                                  编辑
                                </button>
                                <button 
                                  onClick={() => setMcpServices(mcpServices.filter(m => m.id !== mcp.id))}
                                  className="text-red-400 hover:text-red-300 text-xs"
                                >
                                  删除
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Model Management */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-bold text-[#10B981] flex items-center gap-2">
                        <Cpu size={18} />
                        模型连接管理
                      </h4>
                      <button 
                        onClick={() => {
                          setEditingModel(null);
                          setNewModelForm({ name: '', protocol: 'OpenAI', baseUrl: '', apiKey: '' });
                          setIsNewModelModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#10B981]/20 text-[#10B981] rounded-lg hover:bg-[#10B981]/30 transition-all text-xs font-bold"
                      >
                        + 新增模型
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-white/40">
                            <th className="pb-3 font-medium">名称</th>
                            <th className="pb-3 font-medium">协议</th>
                            <th className="pb-3 font-medium">Base URL</th>
                            <th className="pb-3 font-medium text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {models.map(model => (
                            <tr key={model.id} className="hover:bg-white/5 transition-colors">
                              <td className="py-3 font-medium">{model.name}</td>
                              <td className="py-3"><span className="px-2 py-1 bg-white/5 rounded-md text-xs">{model.protocol}</span></td>
                              <td className="py-3 text-white/60 truncate max-w-xs">{model.baseUrl}</td>
                              <td className="py-3 text-right">
                                <button 
                                  onClick={() => {
                                    setEditingModel(model);
                                    setNewModelForm({ name: model.name, protocol: model.protocol, baseUrl: model.baseUrl, apiKey: model.apiKey || '' });
                                    setIsNewModelModalOpen(true);
                                  }}
                                  className="text-[#00D1FF] hover:text-blue-400 mr-3 text-xs"
                                >
                                  编辑
                                </button>
                                <button 
                                  onClick={() => setModels(models.filter(m => m.id !== model.id))}
                                  className="text-red-400 hover:text-red-300 text-xs"
                                >
                                  删除
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Back to Top Button */}
          <AnimatePresence>
            {showScrollTop && activeTab === 'plaza' && (
              <motion.button
                initial={{ opacity: 0, scale: 0.5, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.5, y: 20 }}
                onClick={scrollToTop}
                className="fixed bottom-8 right-8 p-4 bg-[#00D1FF] text-[#0A0F1E] rounded-full shadow-2xl shadow-blue-500/40 hover:scale-110 transition-transform z-50 group"
              >
                <ArrowUp size={24} className="group-hover:-translate-y-1 transition-transform" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Create Agent Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-2xl font-bold ai-gradient-text">新建智能体</h2>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all"
                >
                  <XCircle size={24} />
                </button>
              </div>

              <div className="p-8 overflow-y-auto space-y-6 custom-scrollbar">
                {/* Creation Mode Toggle */}
                <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
                  <button
                    onClick={() => setCreationMode('native')}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${creationMode === 'native' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white'}`}
                  >
                    原生智能体
                  </button>
                  <button
                    onClick={() => setCreationMode('external')}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${creationMode === 'external' ? 'bg-[#00D1FF] text-[#0A0F1E]' : 'text-white/40 hover:text-white'}`}
                  >
                    外部智能体 (Iframe)
                  </button>
                </div>

                {/* Basic Info */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">智能体名称</label>
                    <input 
                      type="text"
                      value={newAgentForm.name}
                      onChange={(e) => setNewAgentForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="例如：全球供应链风控专家"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all"
                    />
                  </div>
                  {creationMode === 'external' ? (
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">外部 URL</label>
                      <input 
                        type="url"
                        value={newAgentForm.externalUrl}
                        onChange={(e) => setNewAgentForm(prev => ({ ...prev, externalUrl: e.target.value }))}
                        placeholder="https://example.com/agent"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all"
                      />
                      <p className="text-[10px] text-white/20 mt-2 italic">注意：确保目标网站允许被 iframe 嵌入 (X-Frame-Options)</p>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">描述</label>
                      <textarea 
                        value={newAgentForm.description}
                        onChange={(e) => setNewAgentForm(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="简述智能体的职责和目标..."
                        rows={3}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all resize-none"
                      />
                    </div>
                  )}
                </div>

                {creationMode === 'native' && (
                  <>
                    <div className="grid grid-cols-2 gap-6">
                      {/* Domain Selection */}
                      <div>
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">所属领域</label>
                        <select 
                          value={newAgentForm.domain}
                          onChange={(e) => setNewAgentForm(prev => ({ ...prev, domain: e.target.value as any }))}
                          className="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00D1FF] transition-all appearance-none"
                        >
                          <option value="business">业务域 (Operations)</option>
                          <option value="finance">财务域 (Finance)</option>
                          <option value="financial">金融域 (Investment)</option>
                        </select>
                      </div>
                      {/* Icon Selection (Simplified) */}
                      <div>
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">图标</label>
                        <div className="flex gap-4">
                          {['Bot', 'ShieldAlert', 'FileText', 'TrendingUp'].map(iconName => (
                            <button
                              key={iconName}
                              onClick={() => setNewAgentForm(prev => ({ ...prev, icon: iconName }))}
                              className={`p-3 rounded-xl border transition-all ${newAgentForm.icon === iconName ? 'bg-[#00D1FF]/20 border-[#00D1FF] text-[#00D1FF]' : 'bg-white/5 border-white/10 text-white/40 hover:border-white/20'}`}
                            >
                              {iconName === 'Bot' && <Bot size={20} />}
                              {iconName === 'ShieldAlert' && <ShieldAlert size={20} />}
                              {iconName === 'FileText' && <FileText size={20} />}
                              {iconName === 'TrendingUp' && <TrendingUp size={20} />}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Skills Selection */}
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">选择技能 (Skills)</label>
                      <div className="grid grid-cols-2 gap-3">
                        {SKILLS.map(skill => (
                          <button
                            key={skill.id}
                            onClick={() => {
                              const currentSkills = newAgentForm.skills || [];
                              const nextSkills = currentSkills.includes(skill.id)
                                ? currentSkills.filter(id => id !== skill.id)
                                : [...currentSkills, skill.id];
                              setNewAgentForm(prev => ({ ...prev, skills: nextSkills }));
                            }}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${newAgentForm.skills?.includes(skill.id) ? 'bg-[#00D1FF]/10 border-[#00D1FF]/50 text-[#00D1FF]' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}`}
                          >
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${newAgentForm.skills?.includes(skill.id) ? 'bg-[#00D1FF] border-[#00D1FF]' : 'border-white/20'}`}>
                              {newAgentForm.skills?.includes(skill.id) && <CheckCircle2 size={12} className="text-[#0A0F1E]" />}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{skill.name}</div>
                              <div className="text-[10px] opacity-60 truncate">{skill.description}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* MCP Services Selection */}
                    <div>
                      <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">连接 MCP 服务 (Data Connectors)</label>
                      <div className="grid grid-cols-2 gap-3">
                        {MCP_SERVICES.map(mcp => (
                          <button
                            key={mcp.id}
                            onClick={() => {
                              const currentMcp = newAgentForm.mcpServices || [];
                              const nextMcp = currentMcp.includes(mcp.id)
                                ? currentMcp.filter(id => id !== mcp.id)
                                : [...currentMcp, mcp.id];
                              setNewAgentForm(prev => ({ ...prev, mcpServices: nextMcp }));
                            }}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${newAgentForm.mcpServices?.includes(mcp.id) ? 'bg-[#8B5CF6]/10 border-[#8B5CF6]/50 text-[#8B5CF6]' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}`}
                          >
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${newAgentForm.mcpServices?.includes(mcp.id) ? 'bg-[#8B5CF6] border-[#8B5CF6]' : 'border-white/20'}`}>
                              {newAgentForm.mcpServices?.includes(mcp.id) && <CheckCircle2 size={12} className="text-white" />}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{mcp.name}</div>
                              <div className="text-[10px] opacity-60 truncate">{mcp.type} Connector</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="p-6 border-t border-white/10 flex gap-4">
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 py-3 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button 
                  onClick={handleCreateAgent}
                  disabled={!newAgentForm.name}
                  className="flex-1 py-3 bg-[#00D1FF] text-[#0A0F1E] font-bold rounded-xl hover:bg-[#00B8E6] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
                >
                  确认创建
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Skill Modal */}
      <AnimatePresence>
        {isAddSkillModalOpen && selectedAgent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold ai-gradient-text">扩展智能体能力</h2>
                  <p className="text-xs text-white/40 mt-1">为 {selectedAgent.name} 添加新的技能和数据连接器</p>
                </div>
                <button 
                  onClick={() => setIsAddSkillModalOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all"
                >
                  <XCircle size={24} />
                </button>
              </div>

              <div className="p-8 overflow-y-auto space-y-8 custom-scrollbar">
                {/* Skills Selection */}
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Zap size={14} className="text-[#F59E0B]" />
                    技能库 (Skills Library)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {SKILLS.map(skill => (
                      <button
                        key={skill.id}
                        onClick={() => {
                          const nextSkills = skillForm.skills.includes(skill.id)
                            ? skillForm.skills.filter(id => id !== skill.id)
                            : [...skillForm.skills, skill.id];
                          setSkillForm(prev => ({ ...prev, skills: nextSkills }));
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${skillForm.skills.includes(skill.id) ? 'bg-[#00D1FF]/10 border-[#00D1FF]/50 text-[#00D1FF]' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}`}
                      >
                        <div className={`w-4 h-4 rounded border flex items-center justify-center ${skillForm.skills.includes(skill.id) ? 'bg-[#00D1FF] border-[#00D1FF]' : 'border-white/20'}`}>
                          {skillForm.skills.includes(skill.id) && <CheckCircle2 size={12} className="text-[#0A0F1E]" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{skill.name}</div>
                          <div className="text-[10px] opacity-60 truncate">{skill.description}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* MCP Services Selection */}
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Globe size={14} className="text-[#8B5CF6]" />
                    MCP 数据连接器 (Data Connectors)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {MCP_SERVICES.map(mcp => (
                      <button
                        key={mcp.id}
                        onClick={() => {
                          const nextMcp = skillForm.mcpServices.includes(mcp.id)
                            ? skillForm.mcpServices.filter(id => id !== mcp.id)
                            : [...skillForm.mcpServices, mcp.id];
                          setSkillForm(prev => ({ ...prev, mcpServices: nextMcp }));
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${skillForm.mcpServices.includes(mcp.id) ? 'bg-[#8B5CF6]/10 border-[#8B5CF6]/50 text-[#8B5CF6]' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'}`}
                      >
                        <div className={`w-4 h-4 rounded border flex items-center justify-center ${skillForm.mcpServices.includes(mcp.id) ? 'bg-[#8B5CF6] border-[#8B5CF6]' : 'border-white/20'}`}>
                          {skillForm.mcpServices.includes(mcp.id) && <CheckCircle2 size={12} className="text-white" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{mcp.name}</div>
                          <div className="text-[10px] opacity-60 truncate">{mcp.type} Connector</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-white/10 flex gap-4">
                <button 
                  onClick={() => setIsAddSkillModalOpen(false)}
                  className="flex-1 py-3 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button 
                  onClick={handleUpdateAgentSkills}
                  className="flex-1 py-3 bg-[#00D1FF] text-[#0A0F1E] font-bold rounded-xl hover:bg-[#00B8E6] transition-all shadow-lg shadow-blue-500/20"
                >
                  保存配置
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Skill Modal */}
      <AnimatePresence>
        {isNewSkillModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-md overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#F59E0B] flex items-center gap-2">
                  <Zap size={20} />
                  {editingSkill ? '编辑技能' : '新增技能'}
                </h2>
                <button 
                  onClick={() => {
                    setIsNewSkillModalOpen(false);
                    setEditingSkill(null);
                  }}
                  className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all"
                >
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">技能名称</label>
                  <input 
                    type="text"
                    value={newSkillForm.name}
                    onChange={(e) => setNewSkillForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="例如：高级财务审计"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">所属类别</label>
                  <select 
                    value={newSkillForm.category}
                    onChange={(e) => setNewSkillForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all appearance-none"
                  >
                    <option value="数据处理">数据处理</option>
                    <option value="合规审计">合规审计</option>
                    <option value="市场分析">市场分析</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">文档 URL</label>
                  <input 
                    type="url"
                    value={newSkillForm.docUrl}
                    onChange={(e) => setNewSkillForm(prev => ({ ...prev, docUrl: e.target.value }))}
                    placeholder="https://docs.example.com/skill"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">AI 指令 (Markdown)</label>
                  <textarea 
                    value={newSkillForm.aiPrompt}
                    onChange={(e) => setNewSkillForm(prev => ({ ...prev, aiPrompt: e.target.value }))}
                    placeholder="输入给 AI 的系统级指令，描述该技能的具体执行逻辑..."
                    rows={6}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all resize-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">技能描述</label>
                  <textarea 
                    value={newSkillForm.description}
                    onChange={(e) => setNewSkillForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="详细描述该技能的功能和适用场景..."
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all resize-none"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-white/10 flex gap-3">
                <button 
                  onClick={() => {
                    setIsNewSkillModalOpen(false);
                    setEditingSkill(null);
                  }}
                  className="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button 
                  onClick={handleCreateSkill}
                  disabled={!newSkillForm.name}
                  className="flex-1 py-2.5 bg-[#F59E0B] text-white text-sm font-bold rounded-xl hover:bg-[#D97706] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-500/20"
                >
                  {editingSkill ? '保存修改' : '创建技能'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New MCP Modal */}
      <AnimatePresence>
        {isNewMcpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-md overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#8B5CF6] flex items-center gap-2">
                  <Globe size={20} />
                  {editingMcp ? '编辑 MCP 服务' : '新增 MCP 服务'}
                </h2>
                <button 
                  onClick={() => {
                    setIsNewMcpModalOpen(false);
                    setEditingMcp(null);
                  }}
                  className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all"
                >
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">服务名称</label>
                  <input 
                    type="text"
                    value={newMcpForm.name}
                    onChange={(e) => setNewMcpForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="例如：SAP ERP 接口"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">连接类型</label>
                  <select 
                    value={newMcpForm.type}
                    onChange={(e) => setNewMcpForm(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all appearance-none"
                  >
                    <option value="SSE">SSE</option>
                    <option value="Stream HTTP">Stream HTTP</option>
                    <option value="RestApi">RestApi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">文档 URL</label>
                  <input 
                    type="url"
                    value={newMcpForm.docUrl}
                    onChange={(e) => setNewMcpForm(prev => ({ ...prev, docUrl: e.target.value }))}
                    placeholder="https://docs.example.com/mcp"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">服务描述</label>
                  <textarea 
                    value={newMcpForm.description}
                    onChange={(e) => setNewMcpForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="描述该 MCP 服务的数据范围和访问权限..."
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all resize-none"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-white/10 flex gap-3">
                <button 
                  onClick={() => {
                    setIsNewMcpModalOpen(false);
                    setEditingMcp(null);
                  }}
                  className="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button 
                  onClick={handleCreateMcp}
                  disabled={!newMcpForm.name}
                  className="flex-1 py-2.5 bg-[#8B5CF6] text-white text-sm font-bold rounded-xl hover:bg-[#7C3AED] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
                >
                  {editingMcp ? '保存修改' : '创建服务'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Model Modal */}
      <AnimatePresence>
        {isNewModelModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-md overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#10B981] flex items-center gap-2">
                  <Cpu size={20} />
                  {editingModel ? '编辑模型' : '新增模型'}
                </h2>
                <button 
                  onClick={() => {
                    setIsNewModelModalOpen(false);
                    setEditingModel(null);
                  }}
                  className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all"
                >
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">模型名称</label>
                  <input 
                    type="text"
                    value={newModelForm.name}
                    onChange={(e) => setNewModelForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="例如：GPT-4 Turbo"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">协议</label>
                  <select 
                    value={newModelForm.protocol}
                    onChange={(e) => setNewModelForm(prev => ({ ...prev, protocol: e.target.value }))}
                    className="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all appearance-none"
                  >
                    <option value="OpenAI">OpenAI</option>
                    <option value="vLLM">vLLM</option>
                    <option value="Ollama">Ollama</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">Base URL</label>
                  <input 
                    type="url"
                    value={newModelForm.baseUrl}
                    onChange={(e) => setNewModelForm(prev => ({ ...prev, baseUrl: e.target.value }))}
                    placeholder="https://api.openai.com/v1"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">API Key (可选)</label>
                  <input 
                    type="password"
                    value={newModelForm.apiKey}
                    onChange={(e) => setNewModelForm(prev => ({ ...prev, apiKey: e.target.value }))}
                    placeholder="sk-..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-white/10 flex gap-3">
                <button 
                  onClick={() => {
                    setIsNewModelModalOpen(false);
                    setEditingModel(null);
                  }}
                  className="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button 
                  onClick={handleCreateModel}
                  disabled={!newModelForm.name}
                  className="flex-1 py-2.5 bg-[#10B981] text-white text-sm font-bold rounded-xl hover:bg-[#059669] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/20"
                >
                  {editingModel ? '保存修改' : '创建模型'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clear History Confirmation Modal */}
      <AnimatePresence>
        {isClearModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-panel w-full max-w-sm overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10"
            >
              <div className="p-6 text-center space-y-4">
                <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto">
                  <Trash2 size={32} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">清空对话历史？</h2>
                  <p className="text-sm text-white/40 mt-2">
                    确定要清空与 <span className="text-white font-medium">{selectedAgent?.name}</span> 的所有对话记录吗？此操作不可撤销。
                  </p>
                </div>
              </div>
              <div className="p-6 border-t border-white/10 flex gap-3">
                <button 
                  onClick={() => setIsClearModalOpen(false)}
                  className="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button 
                  onClick={confirmClearHistory}
                  className="flex-1 py-2.5 bg-red-500 text-white text-sm font-bold rounded-xl hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
                >
                  确定清空
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
