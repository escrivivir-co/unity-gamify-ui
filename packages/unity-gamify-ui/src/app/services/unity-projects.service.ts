import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface UnityProject {
  id: string;
  name: string;
  path: string;
  description?: string;
  thumbnail?: string;
  buildDate?: Date;
  version?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UnityProjectsService {
  private projectsSubject = new BehaviorSubject<UnityProject[]>([]);
  public projects$ = this.projectsSubject.asObservable();

  constructor() {
    this.loadSampleProjects();
  }

  getProjects(): Observable<UnityProject[]> {
    return this.projects$;
  }

  async loadProject(path: string): Promise<UnityProject | null> {
    const projects = this.projectsSubject.value;
    return projects.find(p => p.path === path) || null;
  }

  async addProject(projectData: Partial<UnityProject>): Promise<UnityProject> {
    const newProject: UnityProject = {
      id: this.generateId(),
      name: projectData.name || 'Unnamed Project',
      path: projectData.path || '',
      description: projectData.description,
      thumbnail: projectData.thumbnail,
      buildDate: new Date(),
      version: projectData.version || '1.0.0'
    };

    const currentProjects = this.projectsSubject.value;
    this.projectsSubject.next([...currentProjects, newProject]);
    
    return newProject;
  }

  async removeProject(projectId: string): Promise<void> {
    const currentProjects = this.projectsSubject.value;
    const updatedProjects = currentProjects.filter(p => p.id !== projectId);
    this.projectsSubject.next(updatedProjects);
  }

  private loadSampleProjects(): void {
    const sampleProjects: UnityProject[] = [
      {
        id: 'sample-01',
        name: 'Unity WebGL Demo',
        path: '/assets/unity-builds/demo',
        description: 'Basic Unity WebGL build for testing AlephScript integration',
        thumbnail: '/assets/thumbnails/demo.png',
        buildDate: new Date('2025-01-01'),
        version: '1.0.0'
      },
      {
        id: 'sample-02', 
        name: 'Gamification Test',
        path: '/assets/unity-builds/gamification-test',
        description: 'Advanced Unity project with gamification features',
        thumbnail: '/assets/thumbnails/gamification.png',
        buildDate: new Date('2025-01-15'),
        version: '1.1.0'
      }
    ];

    this.projectsSubject.next(sampleProjects);
  }

  private generateId(): string {
    return 'project-' + Math.random().toString(36).substr(2, 9);
  }
}
