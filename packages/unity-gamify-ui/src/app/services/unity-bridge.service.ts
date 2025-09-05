import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { AlephScriptService, UnityIntegrationMessage } from './aleph-script.service';

declare global {
  interface Window {
    // Unity WebGL communication functions
    SendMessageToUnity?: (gameObjectName: string, methodName: string, parameter: string) => void;
    // Callback for messages from Unity to JavaScript
    ReceiveMessageFromUnity?: (message: string) => void;
    
    // Unity instance and loader
    unityInstance?: any;
    unityGame?: any;
    UnityLoader?: any;
    createUnityInstance?: any;
  }
}

@Injectable({
  providedIn: 'root'
})
export class UnityBridgeService {
  private messagesSubject = new Subject<any>();
  private unityInstance?: any;
  private canvas?: HTMLCanvasElement;
  private isInitialized = false;

  public messages$: Observable<any> = this.messagesSubject.asObservable();

  constructor(private alephScriptService: AlephScriptService) {
    // Set up global callback for Unity messages
    this.setupGlobalMessageReceiver();
    
    // Subscribe to AlephScript messages for Unity
    this.setupAlephScriptIntegration();
  }

  private setupGlobalMessageReceiver(): void {
    // Unity will call this function to send messages to Angular
    window.ReceiveMessageFromUnity = (message: string) => {
      try {
        const parsedMessage = JSON.parse(message);
        console.log('🎮 Message received from Unity:', parsedMessage);
        this.messagesSubject.next(parsedMessage);
        
        // Forward Unity messages to AlephScript based on message type
        this.handleUnityMessage(parsedMessage);
      } catch (error) {
        console.error('Failed to parse Unity message:', message, error);
        // Send raw message if JSON parsing fails
        this.messagesSubject.next({ type: 'raw', content: message });
      }
    };
  }

  private setupAlephScriptIntegration(): void {
    // Subscribe to Unity-specific messages from AlephScript
    this.alephScriptService.unityMessages$.subscribe((message: UnityIntegrationMessage) => {
      this.handleAlephScriptToUnity(message);
    });

    // Subscribe to UI messages that should go to Unity
    this.alephScriptService.getUIMessages('unity_bot_configuration').subscribe((message: any) => {
      this.sendBotConfigurationToUnity(message.payload);
    });

    this.alephScriptService.getUIMessages('unity_message').subscribe((message: any) => {
      this.sendAlephScriptMessage(message.payload);
    });

    console.log('🔗 AlephScript integration setup complete');
  }

  private handleUnityMessage(message: any): void {
    console.log('📤 Processing Unity message:', message);

    // Route Unity messages to appropriate AlephScript channels
    switch (message.type) {
      case 'user_input':
        // User input from Unity -> AlephScript
        this.alephScriptService.notifyUnityUserInput(message.input);
        break;
      
      case 'agent_selection':
        // Agent selection from Unity -> AlephScript
        this.alephScriptService.notifyUnityAgentSelection(message.agentIndex);
        break;
      
      case 'game_event':
        // Game events from Unity -> AlephScript App channel
        this.alephScriptService.notifyUnityGameEvent(message.eventType, message.data);
        break;
      
      case 'performance_report':
        // Performance reports from Unity -> AlephScript Sys channel
        this.alephScriptService.reportPerformance(message.fps, message.memoryUsage);
        break;
      
      case 'error':
        // Unity errors -> AlephScript Sys channel
        this.alephScriptService.sendError(`Unity error: ${message.error}`, message);
        break;

      case 'info':
        // Unity info -> AlephScript Sys channel
        this.alephScriptService.sendInfo(`Unity: ${message.message}`, message);
        break;
      
      default:
        // Generic Unity messages -> AlephScript UI channel
        this.alephScriptService.sendUIMessage('unity_message', message);
        break;
    }
  }

  private handleAlephScriptToUnity(message: UnityIntegrationMessage): void {
    console.log('📥 Processing AlephScript to Unity message:', message);

    switch (message.type) {
      case 'message':
        this.sendAlephScriptMessage(message.data);
        break;
      
      case 'agent_postulations':
        this.sendAgentPostulationsToUnity(message.data);
        break;
      
      case 'notification':
        this.sendNotificationToUnity(message.data);
        break;
      
      case 'phase_change':
        this.sendPhaseChangeToUnity(message.data);
        break;
      
      case 'state_display':
        this.sendStateDisplayToUnity(message.data);
        break;
      
      case 'ui_message':
        this.sendUIMessageToUnity(message.data);
        break;
      
      default:
        this.sendMessage('AlephScriptReceiver', 'OnAlephScriptGeneric', JSON.stringify(message));
        break;
    }
  }

  initialize(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.isInitialized = true;
    console.log('Unity Bridge initialized with canvas:', canvas);
  }

  async loadProject(projectPath: string): Promise<void> {
    if (!this.canvas || !this.isInitialized) {
      throw new Error('Unity Bridge not initialized');
    }

    console.log('Loading Unity project from:', projectPath);

    try {
      // Construct the build configuration
      const buildConfig = {
        dataUrl: `${projectPath}/Build.data`,
        frameworkUrl: `${projectPath}/Build.framework.js`,
        codeUrl: `${projectPath}/Build.wasm`,
        loaderUrl: `${projectPath}/Build.loader.js`,
        webglContextAttributes: {
          preserveDrawingBuffer: false,
        },
      };

      // Check if this is a modern Unity build (2020.1+)
      if (window.createUnityInstance) {
        console.log('Using modern Unity WebGL loader');
        this.unityInstance = await window.createUnityInstance(this.canvas, buildConfig, (progress: number) => {
          console.log('Unity loading progress:', Math.round(progress * 100) + '%');
        });
      } else if (window.UnityLoader) {
        // Legacy Unity loader
        console.log('Using legacy Unity WebGL loader');
        this.unityInstance = window.UnityLoader.instantiate(this.canvas, buildConfig);
      } else {
        throw new Error('Unity WebGL loader not found');
      }

      // Store instance globally for Unity communication
      window.unityInstance = this.unityInstance;
      window.unityGame = this.unityInstance;

      console.log('Unity project loaded successfully');

      // Send initial connection message to Unity with AlephScript integration
      setTimeout(() => {
        this.notifyUnityAngularReady();
        
        // Request bot configuration from AlephScript backend
        this.alephScriptService.requestBotConfiguration();
      }, 2000);

    } catch (error) {
      console.error('Failed to load Unity project:', error);
      throw error;
    }
  }

  sendMessage(gameObjectName: string, methodName: string, parameter?: string): void {
    if (!this.unityInstance) {
      console.warn('Cannot send message: Unity instance not loaded');
      return;
    }

    try {
      // Modern Unity WebGL communication
      if (this.unityInstance.SendMessage) {
        this.unityInstance.SendMessage(gameObjectName, methodName, parameter || '');
        console.log(`Sent message to Unity: ${gameObjectName}.${methodName}`, parameter);
      }
      // Legacy fallback
      else if (window.SendMessageToUnity) {
        window.SendMessageToUnity(gameObjectName, methodName, parameter || '');
        console.log(`Sent message to Unity (legacy): ${gameObjectName}.${methodName}`, parameter);
      } else {
        console.warn('Unity SendMessage method not available');
      }
    } catch (error) {
      console.error('Failed to send message to Unity:', error);
    }
  }

  // === ENHANCED UNITY COMMUNICATION METHODS ===
  
  sendAlephScriptMessage(data: any): void {
    this.sendMessage('AlephScriptReceiver', 'OnAlephScriptMessage', JSON.stringify(data));
  }

  sendBotConfigurationToUnity(botConfig: any): void {
    console.log('🤖 Sending bot configuration to Unity:', botConfig);
    this.sendMessage('AlephScriptReceiver', 'OnBotConfiguration', JSON.stringify({
      type: 'bot_configuration',
      bots: botConfig.bots,
      worldConfig: botConfig.worldConfig,
      timestamp: Date.now()
    }));
  }

  sendAgentPostulationsToUnity(postulations: any): void {
    console.log('👥 Sending agent postulations to Unity:', postulations);
    this.sendMessage('AlephScriptReceiver', 'OnAgentPostulations', JSON.stringify({
      type: 'agent_postulations',
      postulations: postulations.postulations,
      timestamp: Date.now()
    }));
  }

  sendNotificationToUnity(notification: any): void {
    console.log('🔔 Sending notification to Unity:', notification);
    this.sendMessage('AlephScriptReceiver', 'OnNotification', JSON.stringify({
      type: 'notification',
      title: notification.title,
      message: notification.message,
      notificationType: notification.type,
      timestamp: Date.now()
    }));
  }

  sendPhaseChangeToUnity(phaseData: any): void {
    console.log('🔄 Sending phase change to Unity:', phaseData);
    this.sendMessage('AlephScriptReceiver', 'OnPhaseChange', JSON.stringify({
      type: 'phase_change',
      phase: phaseData.phase,
      timestamp: Date.now()
    }));
  }

  sendStateDisplayToUnity(stateData: any): void {
    console.log('📊 Sending state display to Unity:', stateData);
    this.sendMessage('AlephScriptReceiver', 'OnStateDisplay', JSON.stringify({
      type: 'state_display',
      level: stateData.level,
      message: stateData.message,
      timestamp: Date.now()
    }));
  }

  sendUIMessageToUnity(uiData: any): void {
    console.log('🎨 Sending UI message to Unity:', uiData);
    this.sendMessage('AlephScriptReceiver', 'OnUIMessage', JSON.stringify({
      type: 'ui_message',
      data: uiData,
      timestamp: Date.now()
    }));
  }

  // === CONNECTION LIFECYCLE ===

  notifyUnityAngularReady(): void {
    const readyMessage = {
      type: 'angular_ready',
      instanceId: this.alephScriptService.instanceId,
      botName: this.alephScriptService.botName,
      timestamp: Date.now(),
      capabilities: [
        'alephscript_integration',
        '3_channel_communication',
        'bot_configuration',
        'agent_postulations'
      ]
    };

    this.sendMessage('AlephScriptReceiver', 'OnAngularReady', JSON.stringify(readyMessage));
    
    // Also notify AlephScript that Angular is ready
    this.alephScriptService.sendInfo('Angular Unity Bridge ready', readyMessage);
  }

  sendGameCommand(command: string, parameters?: any): void {
    const message = {
      type: 'game-command',
      command,
      parameters: parameters || {},
      timestamp: Date.now()
    };
    this.sendMessage('GameManager', 'OnGameCommand', JSON.stringify(message));
  }

  sendUIUpdate(uiData: any): void {
    this.sendMessage('UIManager', 'OnUIUpdate', JSON.stringify(uiData));
  }

  requestGameState(): void {
    this.sendMessage('GameManager', 'RequestGameState', '');
  }

  // Unity instance management
  
  unload(): void {
    if (this.unityInstance) {
      try {
        if (this.unityInstance.Quit) {
          this.unityInstance.Quit();
        }
      } catch (error) {
        console.error('Error unloading Unity instance:', error);
      }
      
      this.unityInstance = undefined;
      window.unityInstance = undefined;
      window.unityGame = undefined;
    }
  }

  isLoaded(): boolean {
    return !!this.unityInstance;
  }

  getInstance(): any {
    return this.unityInstance;
  }

  // Canvas management
  
  setFullscreen(fullscreen: boolean): void {
    if (!this.unityInstance) return;

    try {
      if (fullscreen) {
        this.unityInstance.SetFullscreen(1);
      } else {
        this.unityInstance.SetFullscreen(0);
      }
    } catch (error) {
      console.error('Failed to set fullscreen mode:', error);
    }
  }

  // Utils for testing and debugging
  
  testCommunication(): void {
    const testMessage = {
      type: 'test-communication',
      message: 'Hello from Unity Bridge Service!',
      timestamp: Date.now(),
      source: 'angular-bridge'
    };

    this.sendMessage('AlephScriptReceiver', 'OnTestMessage', JSON.stringify(testMessage));
  }

  // Get status information
  
  getStatus(): {
    isInitialized: boolean;
    isLoaded: boolean;
    hasCanvas: boolean;
    canvasSize?: { width: number; height: number };
  } {
    return {
      isInitialized: this.isInitialized,
      isLoaded: this.isLoaded(),
      hasCanvas: !!this.canvas,
      canvasSize: this.canvas ? {
        width: this.canvas.width,
        height: this.canvas.height
      } : undefined
    };
  }
}
