import { Routes } from '@angular/router';

import { DashboardComponent } from '../../pages/dashboard/dashboard.component';
import { IconsComponent } from '../../pages/icons/icons.component';
import { MapsComponent } from '../../pages/maps/maps.component';
import { UserProfileComponent } from '../../pages/user-profile/user-profile.component';
import { TablesComponent } from '../../pages/tables/tables.component';

import { MarcasComponent } from '../../pages/marcas/marcas.component';
import { RedesComponent } from '../../pages/redes/redes.component';
import { HorariosComponent } from '../../pages/horarios/horarios.component';
import { PostComponent } from '../../pages/post/post.component';
import { NewPermisosComponent } from '../../pages/new-permisos/new-permisos.component';
import { ComentariosComponent } from '../../pages/comentarios/comentarios.component';
import { ComentariosIgComponent } from '../../pages/comentarios-ig/comentarios-ig.component';

import { AuthGuard } from '../../guards/auth.guard';
import { AdminGuard } from '../../guards/admin.guard';
import { NegocioGuard } from '../../guards/negocio.guard';

export const AdminLayoutRoutes: Routes = [
    { path: 'dashboard',      component: DashboardComponent, canActivate: [ AuthGuard ] },
    { path: 'user-profile',   component: UserProfileComponent },
    { path: 'tables',         component: TablesComponent },
    { path: 'icons',          component: IconsComponent },
    { path: 'maps',           component: MapsComponent },

    { path: 'marcas',         component: MarcasComponent, canActivate: [ AuthGuard ] },
    { path: 'redes',          component: RedesComponent, canActivate: [ AuthGuard ] },
    { path: 'horarios',       component: HorariosComponent, canActivate: [ AuthGuard ] },
    { path: 'post',           component: PostComponent, canActivate: [ AuthGuard ] },
    { path: 'new-permisos',   component: NewPermisosComponent, canActivate: [ AuthGuard ] },
    { path: 'comentarios',    component: ComentariosComponent, canActivate: [ AuthGuard ] },
    { path: 'comentarios-ig',    component: ComentariosIgComponent, canActivate: [ AuthGuard ] },
    
];
