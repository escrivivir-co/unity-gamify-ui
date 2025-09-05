import { Injectable } from '@angular/core';
// Note: Install these dependencies with: npm install rxjs socket.io-client
// import { BehaviorSubject, Observable, Subject, filter } from 'rxjs';
// import { io, Socket } from 'socket.io-client';

// Temporary type definitions until dependencies are installed
interface BehaviorSubject<T> {
  value: T;
  asObservable(): Observable<T>;
  next(value: T): void;
  complete(): void;
}

interface Subject<T> {
  next(value: T): void;
  complete(): void;
}

interface Observable<T> {
  pipe(...operators: any[]): Observable<T>;
}

interface Socket {
  connected: boolean;
  emit(event: string, data?: any): void;
  on(event: string, callback: (data: any) => void): void;
  disconnect(): void;
}

// Temporary implementations (to be replaced when dependencies are installed)
const BehaviorSubject = class {
  value: any;
  constructor(initialValue: any) { this.value = initialValue; }
  asObservable() { return { pipe: () => this } as any; }
  next(value: any) { this.value = value; }
  complete() {}
} as any;

const Subject = class {
  next(value: any) { console.log('Subject.next:', value); }
  complete() {}
  pipe(...args: any[]) { return this; }
} as any;

const io = (url: string, options?: any): Socket => ({
  connected: false,
  emit: (event: string, data?: any) => console.log('Socket emit:', event, data),
  on: (event: string, callback: (data: any) => void) => console.log('Socket on:', event),
  disconnect: () => console.log('Socket disconnect')
});

const filter = (predicate: any) => (source: any) => source;

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

// Channel Message Interfaces following orchestrator pattern
export interface BaseMessage {
  source: string;
  timestamp: number;
}

export interface AppMessage extends BaseMessage {
  type: 'state_transition' | 'action_request' | 'action_result';
  payload: any;
}

export interface SysMessage extends BaseMessage {
  type: 'info' | 'warning' | 'error' | 'health_check';
  payload: any;
}

export interface UIMessage extends BaseMessage {
  type: 'user_input' | 'display_update' | 'notification' | 'phase_change' | 'render_request' | 'unity_message' | 'unity_bot_configuration' | 'unity_agent_selection';
  payload: any;
}

export interface UnityIntegrationMessage {
  type: string;
  data: any;
  instanceId?: string;
  timestamp: number;
}

@Injectable({
  providedIn: 'root'
})
export class AlephScriptService {
  private socket?: Socket;
  private connectionStatusSubject = new BehaviorSubject('disconnected');
  
  // Separate subjects for each channel following orchestrator pattern
  private appMessagesSubject = new Subject();
  private sysMessagesSubject = new Subject();
  private uiMessagesSubject = new Subject();
  private unityMessagesSubject = new Subject();
  
  // Public observables for each channel
  public connectionStatus$ = this.connectionStatusSubject.asObservable();
  public appMessages$ = this.appMessagesSubject;
  public sysMessages$ = this.sysMessagesSubject;
  public uiMessages$ = this.uiMessagesSubject;
  public unityMessages$ = this.unityMessagesSubject;

  // Configuration matching UnityGamificationUI expectations
  private readonly config = {
    serverUrl: 'http://localhost:3000',
    namespace: '/runtime', // Match UnityGamificationUI namespace
    botName: 'UnityGamifyUI_Angular',
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    instanceId: `unity-angular-${Date.now()}`
  };

  constructor() {}

  initialize(): void {
    console.log('🎮 AlephScript Service initialized with 3-channel architecture');
  }

  connect(): void {
    if (this.socket?.connected) {
      console.warn('AlephScript already connected');
      return;
    }

    console.log('🔌 Connecting to AlephScript server...', `${this.config.serverUrl}${this.config.namespace}`);
    this.connectionStatusSubject.next('connecting');

    this.socket = io(`${this.config.serverUrl}${this.config.namespace}`, {
      transports: ['websocket', 'polling'],
      upgrade: true,
      reconnection: this.config.reconnection,
      reconnectionAttempts: this.config.reconnectionAttempts,
      reconnectionDelay: this.config.reconnectionDelay
    });

    this.setupSocketListeners();
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = undefined;
    }
    this.connectionStatusSubject.next('disconnected');
  }

  // === APP CHANNEL METHODS ===
  sendAppMessage(type: AppMessage['type'], payload: any): void {
    if (!this.socket?.connected) {
      console.warn('Cannot send app message: AlephScript not connected');
      return;
    }

    const message: AppMessage = {
      type,
      payload,
      source: this.config.botName,
      timestamp: Date.now()
    };

    console.log(`📱 Sending APP message [${type}]:`, message);
    this.socket.emit('app-message', message);
  }

  sendActionRequest(actionType: string, actionParams: any[] = []): void {
    this.sendAppMessage('action_request', { actionType, actionParams });
  }

  sendStateTransition(targetState: string): void {
    this.sendAppMessage('state_transition', { targetState });
  }

  // === SYS CHANNEL METHODS ===
  sendSysMessage(type: SysMessage['type'], message: string, payload: any = {}): void {
    if (!this.socket?.connected) {
      console.warn('Cannot send sys message: AlephScript not connected');
      return;
    }

    const sysMessage: SysMessage = {
      type,
      payload: { message, ...payload },
      source: this.config.botName,
      timestamp: Date.now()
    };

    console.log(`🔧 Sending SYS message [${type}]:`, sysMessage);
    this.socket.emit('sys-message', sysMessage);
  }

  sendInfo(message: string, payload?: any): void {
    this.sendSysMessage('info', message, payload);
  }

  sendWarning(message: string, payload?: any): void {
    this.sendSysMessage('warning', message, payload);
  }

  sendError(message: string, error?: any): void {
    this.sendSysMessage('error', message, { error });
  }

  // === UI CHANNEL METHODS ===
  sendUIMessage(type: UIMessage['type'], payload: any): void {
    if (!this.socket?.connected) {
      console.warn('Cannot send UI message: AlephScript not connected');
      return;
    }

    const message: UIMessage = {
      type,
      payload,
      source: this.config.botName,
      timestamp: Date.now()
    };

    console.log(`🎨 Sending UI message [${type}]:`, message);
    this.socket.emit('ui-message', message);
  }

  sendUserInput(input: string): void {
    this.sendUIMessage('user_input', { input, instanceId: this.config.instanceId });
  }

  sendAgentSelection(agentIndex: number): void {
    this.sendUIMessage('unity_agent_selection', { index: agentIndex, instanceId: this.config.instanceId });
  }

  // === UNITY INTEGRATION METHODS ===
  sendToUnity(type: string, data: any): void {
    const message: UnityIntegrationMessage = {
      type,
      data,
      instanceId: this.config.instanceId,
      timestamp: Date.now()
    };

    console.log('🎮 Sending to Unity:', message);
    this.unityMessagesSubject.next(message);
  }

  requestBotConfiguration(): void {
    if (!this.socket?.connected) {
      console.warn('Cannot request bot configuration: AlephScript not connected');
      return;
    }

    console.log('🤖 Requesting bot configuration from Unity backend');
    this.socket.emit('unity_request_bot_configuration', { instanceId: this.config.instanceId });
  }

  private setupSocketListeners(): void {
    if (!this.socket) return;

    // === CONNECTION EVENTS ===
    this.socket.on('connect', () => {
      console.log('✅ Connected to AlephScript server');
      this.connectionStatusSubject.next('connected');
      
      // Send initial bot registration to SYS channel
      this.sendInfo('Unity Angular UI connected', {
        botName: this.config.botName,
        instanceId: this.config.instanceId,
        capabilities: ['unity-player', 'gamification-ui', '3-channel-communication'],
        version: '0.1.0'
      });

      // Announce ready state to Unity instances
      this.socket?.emit('unity_instance_ready', { 
        instanceId: this.config.instanceId, 
        unityVersion: 'Angular-WebGL-Player' 
      });

      // Request initial bot configuration
      this.requestBotConfiguration();
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from AlephScript server');
      this.connectionStatusSubject.next('disconnected');
    });

    this.socket.on('connect_error', (error: any) => {
      console.error('🚫 Connection error:', error);
      this.connectionStatusSubject.next('error');
    });

    // === UNITY-SPECIFIC EVENTS (from UnityGamificationUI backend) ===
    this.socket.on('unity_message', (data: any) => {
      console.log('🎮 Unity message received:', data);
      this.sendToUnity('message', data);
    });

    this.socket.on('unity_bot_configuration', (data: any) => {
      console.log('🤖 Bot configuration received:', data);
      this.uiMessagesSubject.next({
        type: 'unity_bot_configuration',
        payload: data,
        source: 'unity-backend',
        timestamp: Date.now()
      });
    });

    this.socket.on('unity_agent_postulations', (data: any) => {
      console.log('👥 Agent postulations received:', data);
      this.sendToUnity('agent_postulations', data);
    });

    this.socket.on('unity_notification', (data: any) => {
      console.log('🔔 Unity notification received:', data);
      this.sendToUnity('notification', data);
    });

    this.socket.on('unity_phase_change', (data: any) => {
      console.log('🔄 Phase change received:', data);
      this.sendToUnity('phase_change', data);
    });

    this.socket.on('unity_state_display', (data: any) => {
      console.log('📊 State display received:', data);
      this.sendToUnity('state_display', data);
    });

    // === 3-CHANNEL EVENTS ===
    this.socket.on('app-message', (message: AppMessage) => {
      console.log('📱 APP channel message:', message);
      this.appMessagesSubject.next(message);
    });

    this.socket.on('sys-message', (message: SysMessage) => {
      console.log('🔧 SYS channel message:', message);
      this.sysMessagesSubject.next(message);
    });

    this.socket.on('ui-message', (message: UIMessage) => {
      console.log('🎨 UI channel message:', message);
      this.uiMessagesSubject.next(message);
      
      // Forward Unity-specific UI messages to Unity player
      if (message.type === 'unity_message' || message.payload?.target === 'unity') {
        this.sendToUnity('ui_message', message.payload);
      }
    });

    // === ERROR HANDLING ===
    this.socket.on('error', (error: any) => {
      console.error('🚫 Socket error:', error);
      this.connectionStatusSubject.next('error');
      this.sendError('Socket error occurred', error);
    });
  }

  // === CHANNEL FILTERING HELPERS ===
  getAppMessages(type?: string): any {
    // TODO: Implement proper filtering when RxJS is installed
    return this.appMessages$;
  }

  getSysMessages(type?: string): any {
    // TODO: Implement proper filtering when RxJS is installed
    return this.sysMessages$;
  }

  getUIMessages(type?: string): any {
    // TODO: Implement proper filtering when RxJS is installed
    return this.uiMessages$;
  }

  getUnityMessages(type?: string): any {
    // TODO: Implement proper filtering when RxJS is installed
    return this.unityMessages$;
  }

  // === UNITY INTEGRATION EVENT SENDERS ===
  notifyUnityUserInput(input: string): void {
    if (this.socket?.connected) {
      this.socket.emit('unity_user_input', { 
        input, 
        instanceId: this.config.instanceId 
      });
    }
    this.sendUserInput(input);
  }

  notifyUnityAgentSelection(agentIndex: number): void {
    if (this.socket?.connected) {
      this.socket.emit('unity_agent_selection', { 
        index: agentIndex, 
        instanceId: this.config.instanceId 
      });
    }
    this.sendAgentSelection(agentIndex);
  }

  notifyUnityGameEvent(eventType: string, payload: any): void {
    if (this.socket?.connected) {
      this.socket.emit('unity_game_event', { 
        eventType, 
        payload, 
        instanceId: this.config.instanceId 
      });
    }
    this.sendActionRequest(`unity_${eventType}`, [payload]);
  }

  // === PERFORMANCE MONITORING ===
  reportPerformance(fps: number, memoryUsage: number): void {
    if (this.socket?.connected) {
      this.socket.emit('unity_performance_report', {
        fps,
        memoryUsage,
        instanceId: this.config.instanceId
      });
    }
  }

  // === STATUS GETTERS ===
  get isConnected(): boolean {
    return this.socket?.connected || false;
  }

  get currentStatus(): ConnectionStatus {
    return this.connectionStatusSubject.value;
  }

  get instanceId(): string {
    return this.config.instanceId;
  }

  get botName(): string {
    return this.config.botName;
  }

  // === CLEANUP ===
  destroy(): void {
    this.disconnect();
    this.appMessagesSubject.complete();
    this.sysMessagesSubject.complete();
    this.uiMessagesSubject.complete();
    this.unityMessagesSubject.complete();
    this.connectionStatusSubject.complete();
  }
}
