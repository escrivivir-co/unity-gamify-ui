import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ProjectListComponent } from './components/project-list/project-list.component';
import { UnityPlayerComponent } from './components/unity-player/unity-player.component';
import { NavigationService, AppView } from './services/navigation.service';
import { UnityProjectsService } from './services/unity-projects.service';
import { AlephScriptService } from './services/aleph-script.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule,
    MatTooltipModule,
    ProjectListComponent,
    UnityPlayerComponent
  ],
  template: `
    <mat-toolbar color="primary">
      <mat-icon>videogame_asset</mat-icon>
      <span class="app-title">Unity Gamify UI</span>
      <span class="spacer"></span>
      
      <button 
        mat-icon-button 
        (click)="goHome()"
        [disabled]="currentView === 'project-list'"
        matTooltip="Back to Projects">
        <mat-icon>home</mat-icon>
      </button>
      
      <button 
        mat-icon-button 
        (click)="toggleAlephScript()"
        [color]="isAlephScriptConnected ? 'accent' : 'warn'"
        [matTooltip]="isAlephScriptConnected ? 'AlephScript Connected' : 'AlephScript Disconnected'">
        <mat-icon>{{ isAlephScriptConnected ? 'wifi' : 'wifi_off' }}</mat-icon>
      </button>
    </mat-toolbar>

    <main class="main-content">
      <div [ngSwitch]="currentView">
        <!-- Project List View -->
        <app-project-list 
          *ngSwitchCase="'project-list'"
          (projectSelected)="onProjectSelected($event)">
        </app-project-list>
        
        <!-- Unity Player View -->
        <app-unity-player 
          *ngSwitchCase="'unity-player'"
          [projectPath]="selectedProjectPath"
          (backToProjects)="goHome()"
          (unityMessage)="onUnityMessage($event)">
        </app-unity-player>
        
        <!-- Default/Loading View -->
        <div *ngSwitchDefault class="loading-container">
          <mat-icon>videogame_asset</mat-icon>
          <h2>Unity Gamify UI</h2>
          <p>Loading...</p>
        </div>
      </div>
    </main>
  `,
  styles: [`
    .app-title {
      margin-left: 8px;
    }
    
    .spacer {
      flex: 1 1 auto;
    }
    
    .main-content {
      height: calc(100vh - 64px);
      overflow: hidden;
    }
    
    .loading-container {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 100%;
      text-align: center;
    }
    
    .loading-container mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      margin-bottom: 16px;
      opacity: 0.5;
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  currentView: AppView = 'project-list';
  selectedProjectPath?: string;
  isAlephScriptConnected = false;

  constructor(
    private navigationService: NavigationService,
    private unityProjectsService: UnityProjectsService,
    private alephScriptService: AlephScriptService
  ) {}

  ngOnInit(): void {
    // Subscribe to navigation changes
    this.navigationService.currentView$
      .pipe(takeUntil(this.destroy$))
      .subscribe(view => {
        this.currentView = view;
      });

    // Subscribe to AlephScript connection status
    this.alephScriptService.connectionStatus$
      .pipe(takeUntil(this.destroy$))
      .subscribe((status: string) => {
        this.isAlephScriptConnected = status === 'connected';
      });

    // Initialize services
    this.alephScriptService.initialize();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.alephScriptService.disconnect();
  }

  onProjectSelected(projectPath: string): void {
    this.selectedProjectPath = projectPath;
    this.navigationService.navigateToUnityPlayer();
  }

  goHome(): void {
    this.selectedProjectPath = undefined;
    this.navigationService.navigateToProjectList();
  }

  toggleAlephScript(): void {
    if (this.isAlephScriptConnected) {
      this.alephScriptService.disconnect();
    } else {
      this.alephScriptService.connect();
    }
  }

  onUnityMessage(message: any): void {
    // Forward Unity messages to AlephScript
    console.log('Unity message received:', message);
    this.alephScriptService.sendActionRequest('unity-message', [
      message,
      { timestamp: Date.now() }
    ]);
  }
}
