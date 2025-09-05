import { 
  Component, 
  Input, 
  Output, 
  EventEmitter, 
  OnInit, 
  OnDestroy, 
  ViewChild, 
  ElementRef,
  AfterViewInit 
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AlephScriptService } from '../../services/aleph-script.service';
import { UnityBridgeService } from '../../services/unity-bridge.service';

declare global {
  interface Window {
    unityInstance?: any;
    UnityLoader?: any;
    // For modern Unity WebGL builds
    createUnityInstance?: any;
  }
}

@Component({
  selector: 'app-unity-player',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCardModule,
    MatSnackBarModule
  ],
  template: `
    <div class="unity-player-container">
      <!-- Loading Overlay -->
      <div class="loading-overlay" *ngIf="isLoading">
        <div class="loading-content">
          <mat-spinner diameter="60"></mat-spinner>
          <h3>Loading Unity Project</h3>
          <p>{{ loadingMessage }}</p>
        </div>
      </div>

      <!-- Unity Player Area -->
      <div class="unity-game-area" [class.loaded]="isUnityLoaded">
        <canvas 
          #unityCanvas
          id="unity-canvas"
          class="unity-canvas"
          [width]="canvasWidth"
          [height]="canvasHeight">
        </canvas>
        
        <!-- Unity Controls -->
        <div class="unity-controls" *ngIf="isUnityLoaded">
          <button 
            mat-icon-button 
            color="primary"
            (click)="toggleFullscreen()"
            matTooltip="Toggle Fullscreen">
            <mat-icon>{{ isFullscreen ? 'fullscreen_exit' : 'fullscreen' }}</mat-icon>
          </button>
          
          <button 
            mat-icon-button 
            color="warn"
            (click)="restartUnity()"
            matTooltip="Restart Unity">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>
      </div>

      <!-- Communication Panel -->
      <div class="communication-panel" *ngIf="showCommunicationPanel">
        <mat-card>
          <mat-card-header>
            <mat-card-title>Unity ↔ AlephScript</mat-card-title>
            <button 
              mat-icon-button 
              (click)="toggleCommunicationPanel()"
              matTooltip="Hide Communication Panel">
              <mat-icon>close</mat-icon>
            </button>
          </mat-card-header>
          
          <mat-card-content>
            <div class="message-log" #messageLog>
              <div 
                *ngFor="let msg of communicationLog" 
                class="log-entry"
                [class]="msg.direction">
                <strong>{{ msg.timestamp | date:'HH:mm:ss' }}</strong>
                <span class="direction">{{ msg.direction === 'to-unity' ? '→ Unity' : '← Unity' }}</span>
                <div class="message-content">{{ msg.content | json }}</div>
              </div>
            </div>
          </mat-card-content>
          
          <mat-card-actions>
            <button mat-button (click)="clearLog()">Clear Log</button>
            <button mat-button (click)="sendTestMessage()">Send Test</button>
          </mat-card-actions>
        </mat-card>
      </div>

      <!-- Bottom Toolbar -->
      <div class="bottom-toolbar">
        <button 
          mat-raised-button 
          color="primary"
          (click)="backToProjects.emit()">
          <mat-icon>arrow_back</mat-icon>
          Back to Projects
        </button>

        <div class="toolbar-spacer"></div>

        <button 
          mat-icon-button
          (click)="toggleCommunicationPanel()"
          [color]="showCommunicationPanel ? 'accent' : 'primary'"
          matTooltip="Toggle Communication Panel">
          <mat-icon>chat</mat-icon>
        </button>

        <div class="status-indicator" [class]="connectionStatus">
          <mat-icon>{{ connectionStatus === 'connected' ? 'wifi' : 'wifi_off' }}</mat-icon>
          <span>{{ connectionStatus | titlecase }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .unity-player-container {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .loading-content {
      text-align: center;
      color: white;
    }

    .loading-content h3 {
      margin: 24px 0 8px 0;
      font-weight: 300;
    }

    .loading-content p {
      margin: 0;
      opacity: 0.8;
    }

    .unity-game-area {
      flex: 1;
      position: relative;
      background: #000;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .unity-canvas {
      max-width: 100%;
      max-height: 100%;
      display: block;
      background: #000;
    }

    .unity-game-area.loaded .unity-canvas {
      box-shadow: 0 4px 24px rgba(0,0,0,0.3);
    }

    .unity-controls {
      position: absolute;
      top: 16px;
      right: 16px;
      display: flex;
      gap: 8px;
      background: rgba(0, 0, 0, 0.5);
      border-radius: 8px;
      padding: 8px;
    }

    .communication-panel {
      position: fixed;
      top: 64px;
      right: 16px;
      width: 400px;
      max-height: 60vh;
      z-index: 100;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    }

    .message-log {
      height: 300px;
      overflow-y: auto;
      border: 1px solid #ddd;
      padding: 12px;
      font-family: 'Courier New', monospace;
      font-size: 11px;
      background: #fafafa;
    }

    .log-entry {
      margin-bottom: 12px;
      padding: 8px;
      border-radius: 4px;
      border-left: 3px solid #ccc;
    }

    .log-entry.to-unity {
      border-left-color: #4caf50;
      background: #e8f5e8;
    }

    .log-entry.from-unity {
      border-left-color: #2196f3;
      background: #e3f2fd;
    }

    .log-entry strong {
      font-size: 10px;
      opacity: 0.6;
    }

    .direction {
      margin-left: 8px;
      font-weight: bold;
      font-size: 10px;
    }

    .message-content {
      margin-top: 4px;
      word-break: break-all;
    }

    .bottom-toolbar {
      height: 60px;
      background: white;
      border-top: 1px solid #ddd;
      display: flex;
      align-items: center;
      padding: 0 16px;
      gap: 16px;
    }

    .toolbar-spacer {
      flex: 1;
    }

    .status-indicator {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
    }

    .status-indicator.connected {
      background: #e8f5e8;
      color: #2e7d32;
    }

    .status-indicator.disconnected {
      background: #ffebee;
      color: #c62828;
    }

    .status-indicator mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    @media (max-width: 768px) {
      .communication-panel {
        width: calc(100vw - 32px);
        right: 16px;
        left: 16px;
      }
    }
  `]
})
export class UnityPlayerComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input() projectPath?: string;
  @Output() backToProjects = new EventEmitter<void>();
  @Output() unityMessage = new EventEmitter<any>();

  @ViewChild('unityCanvas', { static: true }) unityCanvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('messageLog') messageLogRef?: ElementRef;

  private destroy$ = new Subject<void>();

  // Unity state
  isLoading = false;
  isUnityLoaded = false;
  loadingMessage = 'Initializing...';
  isFullscreen = false;

  // Canvas dimensions
  canvasWidth = 960;
  canvasHeight = 540;

  // Communication
  showCommunicationPanel = false;
  connectionStatus = 'disconnected';
  communicationLog: Array<{
    timestamp: Date;
    direction: 'to-unity' | 'from-unity';
    content: any;
  }> = [];

  constructor(
    private alephScriptService: AlephScriptService,
    private unityBridgeService: UnityBridgeService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    // Subscribe to AlephScript connection status
    this.alephScriptService.connectionStatus$
      .pipe(takeUntil(this.destroy$))
      .subscribe((status: string) => {
        this.connectionStatus = status;
      });

    // Subscribe to AlephScript UI messages for Unity
    this.alephScriptService.uiMessages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message: any) => {
        if (message.type === 'unity_game_event') {
          this.sendMessageToUnity(message.data);
        }
      });

    // Subscribe to Unity bridge events
    this.unityBridgeService.messages$
      .pipe(takeUntil(this.destroy$))
      .subscribe(message => {
        this.onMessageFromUnity(message);
      });
  }

  ngAfterViewInit(): void {
    if (this.projectPath) {
      this.loadUnityProject();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.unloadUnity();
  }

  private async loadUnityProject(): Promise<void> {
    if (!this.projectPath || this.isLoading) return;

    this.isLoading = true;
    this.loadingMessage = 'Loading Unity WebGL build...';

    try {
      // Update canvas size based on container
      this.updateCanvasSize();

      // Initialize Unity bridge
      this.unityBridgeService.initialize(this.unityCanvasRef.nativeElement);

      // Load the Unity build
      await this.unityBridgeService.loadProject(this.projectPath);

      this.isUnityLoaded = true;
      this.snackBar.open('Unity project loaded successfully', 'Close', {
        duration: 3000
      });

      // Test communication
      setTimeout(() => {
        this.sendTestMessage();
      }, 2000);

    } catch (error) {
      console.error('Failed to load Unity project:', error);
      this.snackBar.open('Failed to load Unity project', 'Close', {
        duration: 5000
      });
    } finally {
      this.isLoading = false;
    }
  }

  private updateCanvasSize(): void {
    const container = this.unityCanvasRef.nativeElement.parentElement;
    if (container) {
      const rect = container.getBoundingClientRect();
      const aspectRatio = 16 / 9; // Standard game aspect ratio
      
      let width = rect.width - 32; // Account for padding
      let height = width / aspectRatio;
      
      if (height > rect.height - 100) { // Account for controls
        height = rect.height - 100;
        width = height * aspectRatio;
      }
      
      this.canvasWidth = Math.floor(width);
      this.canvasHeight = Math.floor(height);
    }
  }

  private sendMessageToUnity(message: any): void {
    if (!this.isUnityLoaded) return;

    this.addToCommunicationLog('to-unity', message);
    this.unityBridgeService.sendMessage('AlephScriptReceiver', 'OnMessageFromAngular', JSON.stringify(message));
  }

  private onMessageFromUnity(message: any): void {
    this.addToCommunicationLog('from-unity', message);
    
    // Forward to AlephScript UI channel as user input
    this.alephScriptService.sendUserInput(JSON.stringify(message));

    // Emit for parent component
    this.unityMessage.emit(message);
  }

  toggleFullscreen(): void {
    if (!this.unityCanvasRef) return;

    if (!this.isFullscreen) {
      this.unityCanvasRef.nativeElement.requestFullscreen();
      this.isFullscreen = true;
    } else {
      document.exitFullscreen();
      this.isFullscreen = false;
    }
  }

  restartUnity(): void {
    this.unloadUnity();
    setTimeout(() => {
      this.loadUnityProject();
    }, 1000);
  }

  toggleCommunicationPanel(): void {
    this.showCommunicationPanel = !this.showCommunicationPanel;
    
    if (this.showCommunicationPanel) {
      setTimeout(() => {
        this.scrollToBottomOfLog();
      }, 100);
    }
  }

  sendTestMessage(): void {
    const testMessage = {
      type: 'test-message',
      timestamp: Date.now(),
      data: {
        message: 'Hello from Angular!',
        connectionStatus: this.connectionStatus,
        projectPath: this.projectPath
      }
    };

    this.sendMessageToUnity(testMessage);
  }

  clearLog(): void {
    this.communicationLog = [];
  }

  private addToCommunicationLog(direction: 'to-unity' | 'from-unity', content: any): void {
    this.communicationLog.push({
      timestamp: new Date(),
      direction,
      content
    });

    // Keep only last 100 messages
    if (this.communicationLog.length > 100) {
      this.communicationLog = this.communicationLog.slice(-100);
    }

    // Auto-scroll if panel is open
    if (this.showCommunicationPanel) {
      setTimeout(() => {
        this.scrollToBottomOfLog();
      }, 50);
    }
  }

  private scrollToBottomOfLog(): void {
    if (this.messageLogRef) {
      const element = this.messageLogRef.nativeElement;
      element.scrollTop = element.scrollHeight;
    }
  }

  private unloadUnity(): void {
    this.unityBridgeService.unload();
    this.isUnityLoaded = false;
    window.unityInstance = undefined;
  }
}
