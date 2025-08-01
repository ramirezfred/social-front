import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';

import { RouterModule } from '@angular/router';

import { AppComponent } from './app.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';

import { NgbModule } from '@ng-bootstrap/ng-bootstrap';

import { AppRoutingModule } from './app.routing';
import { ComponentsModule } from './components/components.module';

import {MatPaginatorModule} from '@angular/material/paginator';


import {
  FacebookLoginProvider,
  SocialLoginModule,
  SocialAuthServiceConfig,
} from 'angularx-social-login';

const fbLoginOptions = {

  //Facebook
  //scope: 'email,pages_show_list,pages_read_engagement,pages_read_user_content,pages_manage_posts,pages_manage_engagement,public_profile',
  //scope: 'pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement,public_profile',
  scope: 'pages_show_list,pages_manage_posts,pages_read_engagement,public_profile',

  //Instagram
  //scope: 'pages_show_list,instagram_basic,instagram_content_publish,public_profile',

  //Facebook e Instagram
  //scope: 'pages_show_list,pages_manage_posts,pages_read_engagement,instagram_basic,instagram_content_publish,public_profile',

  return_scopes: true,
  enable_profile_selector: true
};


@NgModule({
  imports: [
    BrowserAnimationsModule,
    FormsModule,
    BrowserModule,
    HttpClientModule,
    ComponentsModule,
    NgbModule,
    RouterModule,
    AppRoutingModule,

    ReactiveFormsModule,
    MatPaginatorModule,

    SocialLoginModule,

  ],
  declarations: [
    AppComponent,
    AdminLayoutComponent,
    AuthLayoutComponent
  ],
  providers: [
    {
      provide: 'SocialAuthServiceConfig',
      useValue: {
        autoLogin: false,
        providers: [
          {
            id: FacebookLoginProvider.PROVIDER_ID,
            //id: 'facebook-provider-id-1',
            provider: new FacebookLoginProvider('480739347512010'),
            //provider: new FacebookLoginProvider('480739347512010', fbLoginOptions),
            //provider: new FacebookLoginProvider('131198609825327', fbLoginOptions),
            //provider: new FacebookLoginProvider('131198609825327'),
          },
          /*{
            id: FacebookLoginProvider.PROVIDER_ID,
            //id: 'facebook-provider-id-2',
            provider: new FacebookLoginProvider('774400917602183'),
          },*/
        ],
      } as SocialAuthServiceConfig,
    },
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
