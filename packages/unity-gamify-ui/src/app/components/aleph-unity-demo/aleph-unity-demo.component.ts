import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AlephScriptService, AppMessage, SysMessage, UIMessage } from '../services/aleph-script.service';
import { UnityBridgeService } from '../services/unity-bridge.service';

// Example component showing full 3-channel integration
@Component({
  selector: 'app-aleph-unity-demo',
  template: `
    <div class="aleph-unity-demo">
      <h2>🎮 AlephScript Unity Integration Demo</h2>
      
      <!-- Connection Status -->
      <div class="connection-status">
        <p>AlephScript Status: 
          <span [class]="'status-' + alephScriptService.currentStatus">
            {{ alephScriptService.currentStatus }}
          </span>
        </p>
        <p>Unity Status: 
          <span [class]="unityBridge.isLoaded() ? 'status-connected' : 'status-disconnected'">
            {{ unityBridge.isLoaded() ? 'loaded' : 'not loaded' }}
          </span>
        </p>
      </div>

      <!-- 3-Channel Controls -->
      <div class="channel-controls">
        <div class="channel app-channel">
          <h3>📱 APP Channel</h3>
          <button (click)="sendAppMessage()">Send State Transition</button>
          <button (click)="requestGameState()">Request Game State</button>
        </div>

        <div class="channel sys-channel">
          <h3>🔧 SYS Channel</h3>
          <button (click)="sendSysInfo()">Send Info</button>
          <button (click)="sendSysWarning()">Send Warning</button>
          <button (click)="reportPerformance()">Report Performance</button>
        </div>

        <div class="channel ui-channel">
          <h3>🎨 UI Channel</h3>
          <input #userInput placeholder="Enter user input" />
          <button (click)="sendUserInput(userInput.value); userInput.value=''">Send User Input</button>
          <button (click)="selectRandomAgent()">Select Random Agent</button>
        </div>
      </div>

      <!-- Unity Communication -->
      <div class="unity-controls">
        <h3>🎮 Unity Direct Communication</h3>
        <button (click)="testUnityCommunication()">Test Unity Communication</button>
        <button (click)="requestBotConfig()">Request Bot Configuration</button>
        <button (click)="sendGameEvent()">Send Game Event to Unity</button>
      </div>

      <!-- Message Logs -->
      <div class="message-logs">
        <div class="log app-log">
          <h4>📱 APP Messages</h4>
          <div class="log-messages">
            <div *ngFor="let msg of appMessages" class="log-message">
              <span class="timestamp">{{ msg.timestamp | date:'HH:mm:ss.SSS' }}</span>
              <span class="type">{{ msg.type }}</span>
              <span class="source">{{ msg.source }}</span>
              <pre>{{ msg.payload | json }}</pre>
            </div>
          </div>
        </div>

        <div class="log sys-log">
          <h4>🔧 SYS Messages</h4>
          <div class="log-messages">
            <div *ngFor="let msg of sysMessages" class="log-message">
              <span class="timestamp">{{ msg.timestamp | date:'HH:mm:ss.SSS' }}</span>
              <span class="type">{{ msg.type }}</span>
              <span class="source">{{ msg.source }}</span>
              <pre>{{ msg.payload | json }}</pre>
            </div>
          </div>
        </div>

        <div class="log ui-log">
          <h4>🎨 UI Messages</h4>
          <div class="log-messages">
            <div *ngFor="let msg of uiMessages" class="log-message">
              <span class="timestamp">{{ msg.timestamp | date:'HH:mm:ss.SSS' }}</span>
              <span class="type">{{ msg.type }}</span>
              <span class="source">{{ msg.source }}</span>
              <pre>{{ msg.payload | json }}</pre>
            </div>
          </div>
        </div>

        <div class="log unity-log">
          <h4>🎮 Unity Messages</h4>
          <div class="log-messages">
            <div *ngFor="let msg of unityMessages" class="log-message">
              <span class="timestamp">{{ msg.timestamp | date:'HH:mm:ss.SSS' }}</span>
              <span class="type">{{ msg.type }}</span>
              <pre>{{ msg.data | json }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .aleph-unity-demo {
      padding: 20px;
      font-family: monospace;
    }
    
    .connection-status {
      background: #f5f5f5;
      padding: 10px;
      margin-bottom: 20px;
      border-radius: 4px;
    }
    
    .status-connected { color: green; font-weight: bold; }
    .status-disconnected { color: red; font-weight: bold; }
    .status-connecting { color: orange; font-weight: bold; }
    .status-error { color: red; font-weight: bold; }
    
    .channel-controls {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 20px;
      margin-bottom: 20px;
    }
    
    .channel {
      border: 1px solid #ddd;
      padding: 15px;
      border-radius: 4px;
    }
    
    .app-channel { border-left: 4px solid #2196F3; }
    .sys-channel { border-left: 4px solid #FF9800; }
    .ui-channel { border-left: 4px solid #4CAF50; }
    
    .unity-controls {
      background: #e3f2fd;
      padding: 15px;
      margin-bottom: 20px;
      border-radius: 4px;
      border-left: 4px solid #1976D2;
    }
    
    button {
      margin: 5px;
      padding: 8px 12px;
      background: #007acc;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
    
    button:hover { background: #005999; }
    
    input {
      margin: 5px;
      padding: 8px;
      border: 1px solid #ccc;
      border-radius: 4px;
      min-width: 200px;
    }
    
    .message-logs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 20px;
    }
    
    .log {
      border: 1px solid #ddd;
      border-radius: 4px;
      height: 300px;
    }
    
    .log h4 {
      margin: 0;
      padding: 10px;
      background: #f5f5f5;
      border-bottom: 1px solid #ddd;
    }
    
    .log-messages {
      height: 260px;
      overflow-y: auto;
      padding: 10px;
    }
    
    .log-message {
      margin-bottom: 10px;
      padding: 5px;
      background: #fafafa;
      border-radius: 2px;
      font-size: 12px;
    }
    
    .timestamp { color: #666; margin-right: 10px; }
    .type { color: #007acc; margin-right: 10px; font-weight: bold; }
    .source { color: #666; margin-right: 10px; }
    
    pre {
      margin: 5px 0 0 0;
      font-size: 11px;
      color: #333;
      white-space: pre-wrap;
      word-break: break-all;
    }
  `]
})
export class AlephUnityDemoComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  // Message logs
  appMessages: AppMessage[] = [];
  sysMessages: SysMessage[] = [];
  uiMessages: UIMessage[] = [];
  unityMessages: any[] = [];

  constructor(
    public alephScriptService: AlephScriptService,
    public unityBridge: UnityBridgeService
  ) {}

  ngOnInit(): void {
    this.setupMessageSubscriptions();
    
    // Auto-connect to AlephScript
    setTimeout(() => {
      this.alephScriptService.connect();
    }, 1000);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupMessageSubscriptions(): void {
    // Subscribe to APP channel messages
    this.alephScriptService.appMessages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: AppMessage) => {
        this.appMessages.unshift(message);
        if (this.appMessages.length > 20) this.appMessages.pop();
      });

    // Subscribe to SYS channel messages
    this.alephScriptService.sysMessages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: SysMessage) => {
        this.sysMessages.unshift(message);
        if (this.sysMessages.length > 20) this.sysMessages.pop();
      });

    // Subscribe to UI channel messages
    this.alephScriptService.uiMessages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: UIMessage) => {
        this.uiMessages.unshift(message);
        if (this.uiMessages.length > 20) this.uiMessages.pop();
      });

    // Subscribe to Unity messages
    this.alephScriptService.unityMessages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: any) => {
        this.unityMessages.unshift(message);
        if (this.unityMessages.length > 20) this.unityMessages.pop();
      });

    // Also subscribe to Unity Bridge messages
    this.unityBridge.messages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: any) => {
        console.log('🎮 Unity Bridge message:', message);
      });
  }

  // === APP CHANNEL METHODS ===
  sendAppMessage(): void {
    this.alephScriptService.sendStateTransition('unity-game-active');
  }

  requestGameState(): void {
    this.alephScriptService.sendActionRequest('get_game_state', ['unity']);
  }

  // === SYS CHANNEL METHODS ===
  sendSysInfo(): void {
    this.alephScriptService.sendInfo('Unity demo component is active', {
      component: 'AlephUnityDemoComponent',
      unity_loaded: this.unityBridge.isLoaded()
    });
  }

  sendSysWarning(): void {
    this.alephScriptService.sendWarning('Demo warning from Unity component', {
      level: 'demo',
      timestamp: Date.now()
    });
  }

  reportPerformance(): void {
    // Simulate performance data
    const fps = Math.floor(Math.random() * 60) + 30;
    const memory = Math.floor(Math.random() * 200) + 100;
    this.alephScriptService.reportPerformance(fps, memory);
  }

  // === UI CHANNEL METHODS ===
  sendUserInput(input: string): void {
    if (!input.trim()) return;
    this.alephScriptService.notifyUnityUserInput(input);
  }

  selectRandomAgent(): void {
    const randomIndex = Math.floor(Math.random() * 4);
    this.alephScriptService.notifyUnityAgentSelection(randomIndex);
  }

  // === UNITY DIRECT METHODS ===
  testUnityCommunication(): void {
    this.unityBridge.testCommunication();
  }

  requestBotConfig(): void {
    this.alephScriptService.requestBotConfiguration();
  }

  sendGameEvent(): void {
    this.alephScriptService.notifyUnityGameEvent('demo_event', {
      event_type: 'user_interaction',
      data: {
        action: 'button_click',
        component: 'demo',
        timestamp: Date.now()
      }
    });
  }
}
