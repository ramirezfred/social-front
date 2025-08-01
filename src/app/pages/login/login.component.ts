import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2, OnDestroy  } from '@angular/core';

//Mis imports
import { HttpClient } from '@angular/common/http';
import { APIService } from '../../services/API/API.service';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { SesionService } from '../../services/sesion/sesion.service';

import { FormGroup, FormBuilder, Validators, FormArray, NgForm } from '@angular/forms';

import {
  SocialAuthService,
  FacebookLoginProvider,
  SocialUser,
} from 'angularx-social-login';


@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, OnDestroy {

  // email= 'dev.jhondoe.ve@gmail.com'
	// password='19931772';
  email= ''
  password='';
	private data:any;
	public loading = false;
	submitted = false;

  recordarme = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  loginForm!: FormGroup;
  socialUser!: SocialUser;
  isLoggedin?: boolean = undefined;

  cuentas = [];

  constructor(private http: HttpClient,
              private api_serv: APIService,
              private router: Router,
              private sesion_serv: SesionService,
              private renderer2: Renderer2,
              private formBuilder: FormBuilder,
              private socialAuthService: SocialAuthService
    )
  {
    // this.color_a = this.sesion_serv.getColorA();
    // this.color_b = this.sesion_serv.getColorB();

  }

  ngOnInit() {
    if ( localStorage.getItem('email') ) {
      this.email = localStorage.getItem('email');
      this.recordarme = true;
    }

    // this.loginForm = this.formBuilder.group({
    //   email: ['', Validators.required],
    //   password: ['', Validators.required],
    // });
    // this.socialAuthService.authState.subscribe((user) => {
    //   this.socialUser = user;
    //   this.isLoggedin = user != null;
    //   console.log(this.socialUser);
    //   console.log('suscribe');
    //   if(this.isLoggedin){
    //     //this.me();
    //     this.accounts();
    //   }
    // });
  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
  }



  setGradiente(Color_a : string = this.color_a, Color_b : string = this.color_b) : void {
    //style="background: linear-gradient(87deg, {{color_a}} 0, {{color_b}} 100%) !important;"
    const Gradiente = this.grad.nativeElement;
    //console.log(Gradiente);
    this.renderer2.setStyle(Gradiente, 'background', `linear-gradient(87deg, ${ Color_a } 0, ${ Color_b } 100%)`);
    //bg-gradient-danger
  }

  TerminosCondiciones(){
    this.router.navigateByUrl('/terminos-condiciones');
  }

  AvisoPrivacidad(){
    this.router.navigateByUrl('/aviso-privacidad');
  }

  Registrar(){
    this.router.navigateByUrl('/register');
  }

  Ingresar(){

    this.loading = true;
    this.submitted = true;
   
    var datos= {
      email: this.email,
      password: this.password
    };
    
    /* this.api_serv.postQuery('auth/login/web', datos)
    .subscribe( (data : any ) => {
      console.log(data);
      this.router.navigateByUrl('/dashboard');
    }, (error : any ) => {
      console.log(error);
      //console.log(error.error.error);
      alert(error.error.error);
    }); */

    Swal.fire({
      title: 'Espere',
      text: 'Ingresando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.postQuery('auth/login/web', datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.api_serv.setToken(data.access_token, data.expires_in);
        /* Swal.close ();
        that.router.navigateByUrl('/dashboard'); */

        if ( that.recordarme ) {
          localStorage.setItem('email', that.email);
        }

        that.getUser();
      },
      error(msg) {
        console.log(msg);
        //console.log(msg.error.error);
        //alert(msg.error.error);

        Swal.fire({
          title: 'Error',
          text: msg.error.error,
          icon: 'error'
        });

      }
    });

  }

  getUser(){
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery('auth/user')
    .subscribe({
      next(data : any) {
        console.log(data);
       

        if (data.user.id) {
          that.sesion_serv.setUser(data.user);
          //admin
          Swal.close ();
          //that.router.navigateByUrl('/admin/marcas');
          that.router.navigateByUrl('/admin/redes');
          
        }else{
          Swal.fire({
            title: 'Error',
            text: 'Error al autenticar usuario',
            icon: 'error'
          });
        }
        
      },
      error(msg) {
        console.log(msg);

        Swal.fire({
          title: 'Error',
          text: msg.error.error,
          icon: 'error'
        });

      }
    });

  }

  loginWithFacebook(): void {
    let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID);
  }
  signOut(): void {
    this.socialAuthService.signOut();
  }

  me(){

    let url = 'https://graph.facebook.com/v16.0/me?fields=id%2Cname%2Cemail&access_token='+this.socialUser.authToken;

    var that = this;

    this.http.get(url)
    .subscribe({
      next(data : any) {
        console.log(data);
      },
      error(msg) {
        console.log(msg);

      }
    });
  }


  accounts(){

    let url = 'https://graph.facebook.com/'+this.socialUser.id+'/accounts?access_token='+this.socialUser.authToken;

    var that = this;

    this.http.get(url)
    .subscribe({
      next(data : any) {
        console.log(data);
        if(data){
          if(data.data.length > 0){
            //that.feed(data.data[0].id,data.data[0].access_token);
            that.photo(data.data[0].id,data.data[0].access_token);
            console.log('set de cuentas');
            that.cuentas = data.data;
            // for (var i = 0; i < that.cuentas.length; ++i) {
            //   that.cuentas[i].create_content = false;
            //   for (var j = 0; j < that.cuentas[i].tasks.length; ++j) {
            //     if(that.cuentas[i].tasks[j] == 'CREATE_CONTENT'){
            //       that.cuentas[i].create_content = true;
            //     }
            //   }
            // }

          }else{
            Swal.fire({
              title: 'Info',
              text: 'No posees cuentas de negocio',
              icon: 'info',
            });
          }  
        }else{
          Swal.fire({
            title: 'Info',
            text: 'No posees cuentas de negocio',
            icon: 'info',
          });
        }
      },
      error(msg) {
        console.log(msg);
        Swal.fire({
          title: 'Error',
          text: 'Error al consultar las cuentas de negocio',
          icon: 'error'
        });
      }
    });
  }

  feed(page_id,access_token){

    let url = 'https://graph.facebook.com/'+page_id+'/feed';

    var datos = {
      message: 'Hola mundo desde Angular',
      access_token: access_token
    };

    var that = this;

    this.http.post(url,datos)
    .subscribe({
      next(data : any) {
        console.log(data);
      },
      error(msg) {
        console.log(msg);

      }
    });
  }

  photo(page_id,access_token){

    Swal.fire({
      title: 'Espere',
      text: 'Publicando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    let url = 'https://graph.facebook.com/'+page_id+'/photos';

    var datos= {
      message: 'Hola mundo desde Angular',
      //url:'https://miro.medium.com/max/850/1*Qp11bxYNd1eRU43pYG374Q.png',
      url:'https://apisocial.internow.com.mx/images_uploads/posts/04.06.23.17.50.09.jpg',
      access_token: access_token
    };

    var that = this;

    this.http.post(url,datos)
    .subscribe({
      next(data : any) {
        console.log(data);

        Swal.fire({
          title: 'Info',
          text: 'Publicación exitosa',
          icon: 'info',
        });

      },
      error(msg) {
        console.log(msg);

        Swal.fire({
          title: 'Error',
          text: 'Error al publicar',
          icon: 'error'
        });

      }
    });
  }

  

}
