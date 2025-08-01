import { NgModule } from '@angular/core';
import { HttpClientModule } from '@angular/common/http';import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { ClipboardModule } from 'ngx-clipboard';

import { AdminLayoutRoutes } from './admin-layout.routing';
import { DashboardComponent } from '../../pages/dashboard/dashboard.component';
import { IconsComponent } from '../../pages/icons/icons.component';
import { MapsComponent } from '../../pages/maps/maps.component';
import { UserProfileComponent } from '../../pages/user-profile/user-profile.component';
import { TablesComponent } from '../../pages/tables/tables.component';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
// import { ToastrModule } from 'ngx-toastr';

import {MatPaginatorModule} from '@angular/material/paginator';

import { MarcasComponent } from '../../pages/marcas/marcas.component';
import { RedesComponent } from '../../pages/redes/redes.component';
import { HorariosComponent } from '../../pages/horarios/horarios.component';
import { PostComponent } from '../../pages/post/post.component';
import { NewPermisosComponent } from '../../pages/new-permisos/new-permisos.component';
import { ComentariosComponent } from '../../pages/comentarios/comentarios.component';
import { ComentariosIgComponent } from '../../pages/comentarios-ig/comentarios-ig.component';

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(AdminLayoutRoutes),
    FormsModule,
    HttpClientModule,
    NgbModule,
    ClipboardModule,
    FormsModule,
    ReactiveFormsModule,
    MatPaginatorModule
  ],
  declarations: [
    DashboardComponent,
    UserProfileComponent,
    TablesComponent,
    IconsComponent,
    MapsComponent,

    MarcasComponent,
    RedesComponent,
    HorariosComponent,
    PostComponent,
    NewPermisosComponent,
    ComentariosComponent,
    ComentariosIgComponent,
    
  ]
})

export class AdminLayoutModule {}
