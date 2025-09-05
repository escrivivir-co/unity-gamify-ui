import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type AppView = 'project-list' | 'unity-player';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private currentViewSubject = new BehaviorSubject<AppView>('project-list');
  public currentView$ = this.currentViewSubject.asObservable();

  get currentView(): AppView {
    return this.currentViewSubject.value;
  }

  navigateToProjectList(): void {
    this.currentViewSubject.next('project-list');
  }

  navigateToUnityPlayer(): void {
    this.currentViewSubject.next('unity-player');
  }
}
