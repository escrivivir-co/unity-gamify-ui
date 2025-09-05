import { Component, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatChipsModule } from '@angular/material/chips';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { UnityProject, UnityProjectsService } from '../../services/unity-projects.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatGridListModule,
    MatChipsModule
  ],
  template: `
    <div class="project-list-container">
      <div class="header">
        <h1>Unity Projects</h1>
        <p>Select a Unity WebGL project to load in the player</p>
      </div>

      <div class="projects-grid" *ngIf="projects.length > 0; else noProjects">
        <mat-card 
          *ngFor="let project of projects" 
          class="project-card"
          [class.featured]="project.id === 'sample-01'">
          
          <mat-card-header>
            <mat-card-title>{{ project.name }}</mat-card-title>
            <mat-card-subtitle>{{ project.version }}</mat-card-subtitle>
          </mat-card-header>

          <div class="project-thumbnail" *ngIf="project.thumbnail">
            <img [src]="project.thumbnail" [alt]="project.name" />
          </div>
          <div class="project-thumbnail placeholder" *ngIf="!project.thumbnail">
            <mat-icon>videogame_asset</mat-icon>
          </div>

          <mat-card-content>
            <p class="project-description">{{ project.description }}</p>
            
            <div class="project-meta">
              <mat-chip-listbox class="project-chips">
                <mat-chip *ngIf="project.buildDate">
                  <mat-icon matChipAvatar>schedule</mat-icon>
                  {{ formatDate(project.buildDate) }}
                </mat-chip>
                <mat-chip>
                  <mat-icon matChipAvatar>folder</mat-icon>
                  WebGL Build
                </mat-chip>
              </mat-chip-listbox>
            </div>
          </mat-card-content>

          <mat-card-actions align="end">
            <button 
              mat-button 
              color="primary"
              (click)="selectProject(project)">
              <mat-icon>play_arrow</mat-icon>
              Load Project
            </button>
          </mat-card-actions>
        </mat-card>
      </div>

      <ng-template #noProjects>
        <div class="no-projects">
          <mat-icon>folder_open</mat-icon>
          <h2>No Projects Available</h2>
          <p>Add Unity WebGL builds to get started.</p>
          <button mat-raised-button color="primary" (click)="addProject()">
            <mat-icon>add</mat-icon>
            Add Project
          </button>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .project-list-container {
      padding: 24px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .header {
      text-align: center;
      margin-bottom: 32px;
    }

    .header h1 {
      margin: 0 0 8px 0;
      font-size: 2.5rem;
      font-weight: 300;
    }

    .header p {
      margin: 0;
      font-size: 1.1rem;
      opacity: 0.7;
    }

    .projects-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 24px;
      margin-top: 24px;
    }

    .project-card {
      transition: transform 0.2s, box-shadow 0.2s;
      cursor: pointer;
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .project-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.15);
    }

    .project-card.featured {
      border: 2px solid #3f51b5;
    }

    .project-thumbnail {
      height: 180px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f5f5f5;
      margin: 16px;
      border-radius: 8px;
      overflow: hidden;
    }

    .project-thumbnail img {
      max-width: 100%;
      max-height: 100%;
      object-fit: cover;
    }

    .project-thumbnail.placeholder {
      background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
    }

    .project-thumbnail.placeholder mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      opacity: 0.5;
      color: #1976d2;
    }

    .project-description {
      margin: 16px 0;
      line-height: 1.5;
      color: rgba(0,0,0,0.7);
    }

    .project-meta {
      margin-top: auto;
    }

    .project-chips {
      margin: 8px 0;
    }

    .project-chips mat-chip {
      margin-right: 8px;
    }

    mat-card-content {
      flex-grow: 1;
      display: flex;
      flex-direction: column;
    }

    .no-projects {
      text-align: center;
      padding: 64px 24px;
    }

    .no-projects mat-icon {
      font-size: 72px;
      width: 72px;
      height: 72px;
      margin-bottom: 24px;
      opacity: 0.3;
    }

    .no-projects h2 {
      margin: 0 0 16px 0;
      font-weight: 300;
    }

    .no-projects p {
      margin: 0 0 32px 0;
      opacity: 0.7;
    }
  `]
})
export class ProjectListComponent implements OnInit, OnDestroy {
  @Output() projectSelected = new EventEmitter<string>();

  private destroy$ = new Subject<void>();
  projects: UnityProject[] = [];

  constructor(private unityProjectsService: UnityProjectsService) {}

  ngOnInit(): void {
    this.unityProjectsService.projects$
      .pipe(takeUntil(this.destroy$))
      .subscribe(projects => {
        this.projects = projects;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectProject(project: UnityProject): void {
    this.projectSelected.emit(project.path);
  }

  addProject(): void {
    // TODO: Implement project addition dialog
    console.log('Add project functionality not implemented yet');
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  }
}
