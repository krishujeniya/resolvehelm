/**
 * Typed API client for ResolveHelm Admin Backend.
 */

export interface EventItem {
  id: string;
  message_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';
  attempts: number;
  error?: string | null;
  result?: {
    action?: string;
    section?: string;
    proposed_action?: string;
    reason?: string;
  } | null;
  created_at: string;
  completed_at?: string | null;
}

export interface TicketItem {
  id: string;
  thread_id: string;
  customer: string;
  subject: string;
  category: string;
  status: 'open' | 'answered' | 'escalated' | 'closed' | 'resolved';
  proposed_action?: string | null;
  assigned_to?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketNote {
  id: string;
  ticket_id: string;
  author: string;
  note: string;
  created_at: string;
}

export interface MessageItem {
  id: string;
  ticket_id: string;
  message_id: string;
  direction: 'incoming' | 'outgoing';
  sender: string;
  recipient: string;
  body: string;
  created_at: string;
}

export interface KBEntry {
  id: string;
  section: string;
  title: string;
  content: string;
  updated_at: string;
}

class ApiClient {
  private authHeader: string | null = null;
  private baseUrl: string = (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? 'https://resolvehelm.krishujeniya.workers.dev' : '')).replace(/\/+$/, '');

  constructor() {
    const savedUrl = localStorage.getItem('rh_api_url');
    if (savedUrl) {
      this.baseUrl = savedUrl.trim().replace(/\/+$/, '');
    }
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.trim().replace(/\/+$/, '');
    if (this.baseUrl) {
      localStorage.setItem('rh_api_url', this.baseUrl);
    } else {
      localStorage.removeItem('rh_api_url');
    }
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  setCredentials(user: string, pass: string) {
    this.authHeader = 'Basic ' + btoa(`${user}:${pass}`);
    sessionStorage.setItem('rh_auth', this.authHeader);
  }

  loadSavedCredentials(): boolean {
    const saved = sessionStorage.getItem('rh_auth');
    if (saved) {
      this.authHeader = saved;
      return true;
    }
    return false;
  }

  clearCredentials() {
    this.authHeader = null;
    sessionStorage.removeItem('rh_auth');
  }

  isAuthenticated(): boolean {
    return !!this.authHeader;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers || {});
    if (this.authHeader) {
      headers.set('Authorization', this.authHeader);
    }
    headers.set('Accept', 'application/json');

    const url = endpoint.startsWith('http')
      ? endpoint
      : `${this.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      this.clearCredentials();
      throw new Error('Unauthorized: Please log in');
    }
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(errBody.detail || `Request failed with code ${res.status}`);
    }
    return res.json();
  }

  async verifyAuth(): Promise<{ status: string; user: string }> {
    return this.request('/api/login');
  }

  async getEvents(limit = 50, offset = 0): Promise<EventItem[]> {
    return this.request(`/api/events?limit=${limit}&offset=${offset}`);
  }

  async getTickets(limit = 50, offset = 0): Promise<TicketItem[]> {
    return this.request(`/api/tickets?limit=${limit}&offset=${offset}`);
  }

  async getTicketMessages(ticketId: string): Promise<MessageItem[]> {
    return this.request(`/api/tickets/${ticketId}/messages`);
  }

  async getKnowledgeBase(): Promise<KBEntry[]> {
    return this.request('/api/knowledge-base');
  }

  async updateKnowledgeBase(id: string, title: string, content: string): Promise<{ status: string; entry: KBEntry }> {
    return this.request(`/api/knowledge-base/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content }),
    });
  }

  async triggerPoll(): Promise<{ status: string; processed: number }> {
    return this.request('/api/poll', { method: 'POST' });
  }

  async updateTicket(ticketId: string, updates: { status?: string; assigned_to?: string }): Promise<{ status: string; ticket: TicketItem }> {
    return this.request(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
  }

  async sendManualReply(ticketId: string, body: string): Promise<{ status: string; message_id: string }> {
    return this.request(`/api/tickets/${ticketId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    });
  }

  async getTicketNotes(ticketId: string): Promise<TicketNote[]> {
    return this.request(`/api/tickets/${ticketId}/notes`);
  }

  async addTicketNote(ticketId: string, note: string): Promise<{ status: string; note_id: string }> {
    return this.request(`/api/tickets/${ticketId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
  }

  async simulateEmail(payload: {
    sender_name: string;
    sender_email: string;
    subject: string;
    body: string;
    has_attachments?: boolean;
  }): Promise<{
    status: string;
    ticket_id: string;
    decision: {
      action: 'reply' | 'escalate';
      section: string;
      reply?: string;
      reason: string;
      proposed_action?: string;
    };
  }> {
    return this.request('/api/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
}

export const api = new ApiClient();
