export interface Message {
  role: 'user' | 'model' | 'divider';
  text: string;
  timestamp: number;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  domain: 'business' | 'finance' | 'financial';
  instructions: string;
  skills: string[];
  icon: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
}

export interface MCPService {
  id: string;
  name: string;
  description: string;
  status: 'online' | 'offline';
}
