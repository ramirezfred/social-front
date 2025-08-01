import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2, OnDestroy } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormArray, NgForm, FormControl } from '@angular/forms';
import { ValidadoresService } from '../../services/validadores/validadores.service';

//Mis imports
import { HttpClient } from '@angular/common/http';
import { APIService } from '../../services/API/API.service';
import { Router, ActivatedRoute } from '@angular/router';
import Swal from 'sweetalert2';
import { SesionService } from '../../services/sesion/sesion.service';

import { DomSanitizer } from '@angular/platform-browser';
import { Subscription } from 'rxjs';

import {NgbModal, ModalDismissReasons} from '@ng-bootstrap/ng-bootstrap';

import {
  SocialAuthService,
  FacebookLoginProvider,
  SocialUser,
} from 'angularx-social-login';

@Component({
  selector: 'app-vincular-redes',
  templateUrl: './vincular-redes.component.html',
  styleUrls: ['./vincular-redes.component.scss']
})
export class VincularRedesComponent implements OnInit, OnDestroy {

	private data:any;
	public loading = false;
	submitted = false;

  recordarme = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  //-----------------
  //cliente
  telefono : any = null;
  email : any = null;
  //marca
  marca : any = null;
  costo_marca : any = null;
  estado : any = null;
  servicios = [];
  existe = false;
  //-----------------

  marca_id : any = null;

  red_marca = null;
  red_tipo = null;
  red_alias = '';
  red_user = '';
  red_password = '';
  red_password2 = '';

  @ViewChild('modalRed') modalRed : ElementRef;

  redes = [];
  eliminar_id = null;

  @ViewChild('modalEliminar') modalEliminar : ElementRef;

  loginForm!: FormGroup;
  socialUser!: SocialUser;
  isLoggedin?: boolean = undefined;

  cuentas_fb = [];
  access_token_long_live = null;
  @ViewChild('modalFacebook') modalFacebook : ElementRef;

  socialAuthServiceSubscription : Subscription;

  tipo_login : any = null; //1=facebook 2=instagram 3=twitter

  @ViewChild('modalInstagram') modalInstagram : ElementRef;
  cuentas_ig = [];

  obj_marca = null;

  token_internow = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczpcL1wvYXBpc29jaWFsLmludGVybm93LmNvbS5teFwvYXBpXC9hdXRoXC9sb2dpblwvd2ViIiwiaWF0IjoxNjgyMDIzMzAwLCJleHAiOjE2ODIwNDEzMDAsIm5iZiI6MTY4MjAyMzMwMCwianRpIjoiQzN0SkpjenpOU3ZJNDBnUCIsInN1YiI6MTQsInBydiI6IjIzYmQ1Yzg5NDlmNjAwYWRiMzllNzAxYzQwMDg3MmRiN2E1OTc2ZjcifQ.8nRjNnwSTPnL6H1Gl8n0d-TBYSywcCKFjraSI5ndsPM";

  red_fb = false;

  @ViewChild('canvas') canvas: ElementRef;
  imgPostBase64 = null;
  marcoUrl = '';
  logoUrl = '';
  pexelsUrl = '';
  page_facebook = '';
  page_instagram = '';
  count_marcos_marca = 0;
  marcos = [];
  marcosBase64 = [];

  constructor(private http: HttpClient,
              private api_serv: APIService,
              private router: Router,
              private sesion_serv: SesionService,
              private sanitizer: DomSanitizer,
              private renderer2: Renderer2,
              private activatedRoute: ActivatedRoute,
              private fb: FormBuilder,
              private validadores_serv: ValidadoresService,
              private modalService: NgbModal,
              private socialAuthService: SocialAuthService,
    )
  {
    this.activatedRoute.params.subscribe( params => {
      console.log( params['marca_id'] );

      this.marca_id = params['marca_id'];

    });

   

    
  }

  ngOnInit() {
    if(this.marca_id){
      this.getMarca(this.marca_id);
    }

    // this.loginForm = this.formBuilder.group({
    //   email: ['', Validators.required],
    //   password: ['', Validators.required],
    // });
    this.socialAuthServiceSubscription = this.socialAuthService.authState.subscribe((user) => {
      this.socialUser = user;
      this.isLoggedin = user != null;
      console.log(this.socialUser);
      console.log('suscribe');
      if(this.isLoggedin){
        //this.me();
        //this.accounts();
        this.userAccesTokenLongLive();
      }
    });

  }
  ngOnDestroy() {
    this.socialAuthServiceSubscription.unsubscribe();
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);

  }

  open(content) {
    this.modalService.open(content);
  }

  tratarError(msg : any){
    //token invalido/ausente o token expiro
    if(msg.status == 400 || msg.status == 401){ 
      Swal.fire({
        title: 'Warning',
        text: msg.error.error,
        icon: 'warning'
      });

      this.router.navigateByUrl('/login');
    }
    else { 
      Swal.fire({
        title: 'Error',
        text: msg.error.error,
        icon: 'error'
      });
    }

  }

  setGradiente(Color_a : string = this.color_a, Color_b : string = this.color_b) : void {
    //style="background: linear-gradient(87deg, {{color_a}} 0, {{color_b}} 100%) !important;"
    const Gradiente = this.grad.nativeElement;
    //console.log(Gradiente);
    this.renderer2.setStyle(Gradiente, 'background', `linear-gradient(87deg, ${ Color_a } 0, ${ Color_b } 100%)`);
    //bg-gradient-danger
  }

  getMarca(marca_id){

    this.ressetInfo();
    this.existe = false;

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`marcas/mi_marca/${ marca_id }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        Swal.close ();

        that.email = data.marca.user.email;
        that.telefono = data.marca.user.telefono;

        that.marca = data.marca.nombre;
        that.servicios = data.marca.servicios;

        that.existe = true;

        that.obj_marca = data.marca;
        for (var j = 0; j < that.obj_marca.redes.length; ++j) {
          if(that.obj_marca.redes[j].tipo == 1){
            that.obj_marca.disabled_1 = true;
            that.red_fb = true;
          }
          if(that.obj_marca.redes[j].tipo == 2){
            that.obj_marca.disabled_2 = true;
          }
          if(that.obj_marca.redes[j].tipo == 3){
            that.obj_marca.disabled_3 = true;
          }
        }

        if(!that.red_fb){
          Swal.fire({
            title: '¡Casi has terminado tu proceso!',
            text: 'Solo falta vincular tus redes sociales a través de los botones Facebook e Instagram.',
            //icon: 'info',
            allowOutsideClick: false
          });
        }

        that.getCountMarcosMarca(that.obj_marca.id); 

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  ressetInfo(){
    //cliente
    this.telefono =  null;
    this.email =  null;

    //marca
    this.marca =  null;
    this.costo_marca =  null;
    this.estado =  null;
    this.servicios = [];

    this.obj_marca = null;
  }

  loginWithFacebook(): void {

    let marca = this.obj_marca;
    let tipo = 1;

    this.tipo_login = 1;

    this.red_marca = marca.id;
    this.red_tipo = tipo;
    this.red_alias = '';
    this.red_user = '';
    this.red_password = '';
    this.red_password2 = '';

    let tipo_vinculado = false;
    for (var i = 0; i < marca.redes.length; ++i) {
      if(marca.redes[i].tipo == tipo){
        tipo_vinculado = true;
      } 
    }

    if(!tipo_vinculado){
      //let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID);

      // const fbLoginOptions = {

      //   //Facebook
      //   scope: 'pages_show_list,pages_manage_posts,pages_read_engagement,public_profile',
     
      // };

      const fbLoginOptions = {

        //Facebook
        scope: `pages_show_list,pages_manage_posts,
        pages_read_engagement,public_profile,
        pages_manage_metadata,pages_manage_engagement,pages_read_user_content`,
     
      };

        

      let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID, fbLoginOptions);
      //let test = this.socialAuthService.signIn('facebook-provider-id-1', fbLoginOptions);


    }else{
      Swal.fire({
        title: 'Warning',
        text: 'Ya tines vinculada esta red social a esta marca',
        icon: 'warning'
      });
    }

    
  }

  signOut(): void {
    this.socialAuthService.signOut();
  }


  userAccesTokenLongLive() {

    this.access_token_long_live = null;
    this.cuentas_fb = [];

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`meta/access_token_long_live?access_token=${ this.socialUser.authToken }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.close ();

        that.access_token_long_live = data.meta.access_token;
        that.getAccounts();
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  getAccounts() {

    this.cuentas_fb = [];

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`meta/accounts?user_id=${ this.socialUser.id }&access_token=${ this.access_token_long_live }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.close ();

        if(data.meta.data.length > 0){
          that.cuentas_fb = data.meta.data;
          for (var i = 0; i < that.cuentas_fb.length; ++i) {

            if(i==0){
              that.cuentas_fb[i].sel = true;
            }else{
              that.cuentas_fb[i].sel = false;
            }
            
            // that.cuentas_fb[i].create_content = false;
            // for (var j = 0; j < that.cuentas_fb[i].tasks.length; ++j) {
            //   if(that.cuentas_fb[i].tasks[j] == 'CREATE_CONTENT'){
            //     that.cuentas_fb[i].create_content = true;
            //   }
            // }
          }

          that.modalService.open(that.modalFacebook);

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

        that.tratarError(msg);

      }
    });
  }

  toggleCuentaSelection(cuenta_id){
    //console.log(cuenta_id);

    for (var i = 0; i < this.cuentas_fb.length; ++i) {
      if(this.cuentas_fb[i].id == cuenta_id){
        this.cuentas_fb[i].sel = true;
      }else{
        this.cuentas_fb[i].sel = false;
      }
      
    }
  }

  crearRedMeta(){
    if(this.tipo_login == 1){
      this.crearRedFacebook();
    }else if(this.tipo_login == 2){

      let pagina = null;

      for(var i = 0; i < this.cuentas_fb.length; ++i){
        if(this.cuentas_fb[i].sel){
          pagina = this.cuentas_fb[i];
        }
      }
      

      if(!pagina){
        Swal.fire({
          title: 'Error',
          text: 'Debe seleccionar una de sus páginas',
          icon: 'error'
        });
      }else{
        this.getAccountsIg();
      }

      
    }
  }

  crearRedFacebook(){

    this.page_facebook = '';
    let pagina = null;

    for(var i = 0; i < this.cuentas_fb.length; ++i){
      if(this.cuentas_fb[i].sel){
        pagina = this.cuentas_fb[i];
      }
    }
    

    if(!pagina){
      Swal.fire({
        title: 'Error',
        text: 'Debe seleccionar una de sus páginas',
        icon: 'error'
      });
    }else{

      Swal.fire({
        title: 'Espere',
        text: 'Ejecutando',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      this.page_facebook = pagina.name;

      if(this.count_marcos_marca == 0 && this.marcos.length > 0){
        this.marcosBase64 = [];
        this.setCanvas(this.marcos[0]);
      }

      var datos = {
        brand_id : this.red_marca,
        tipo : this.red_tipo,
        //alias : this.red_alias,
        //user : this.red_user,
        //password : this.red_password,
        meta_user_id : this.socialUser.id,
        page_id : pagina.id,
        page_name : pagina.name,
        //page_image : '',
        access_token : pagina.access_token,
        webhook_id : pagina.id,
        token : this.token_internow,
      };

      var that = this;

      this.api_serv.postQuery(`redes`, datos)
      .subscribe({
        next(data : any) {
          console.log(data);

          that.signOut();
          
          that.modalService.dismissAll();
          Swal.close ();

          that.obj_marca.redes.push(data.red);

          if(that.red_tipo == 1){
            that.obj_marca.disabled_1 = true;
            that.red_fb = true;
          }
          if(that.red_tipo == 2){
            that.obj_marca.disabled_2 = true;
          }
          if(that.red_tipo == 3){
            that.obj_marca.disabled_3 = true;
          }

          Swal.fire({
            title: 'Info',
            text: data.message,
            icon: 'info',
          });

          setTimeout(()=>{
            that.cargarMarcos();
          },300);
          

        },
        error(msg) {
          console.log(msg);

          that.tratarError(msg);

        }
      });

    }

    
  }

  loginWithInstagram(): void {

    let marca = this.obj_marca;
    let tipo = 2;

    this.tipo_login = 2;

    this.red_marca = marca.id;
    this.red_tipo = tipo;
    this.red_alias = '';
    this.red_user = '';
    this.red_password = '';
    this.red_password2 = '';

    let tipo_vinculado = false;
    for (var i = 0; i < marca.redes.length; ++i) {
      if(marca.redes[i].tipo == tipo){
        tipo_vinculado = true;
      } 
    }

    if(!tipo_vinculado){
      //let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID);

      // const fbLoginOptions = {
        
      //   //Instagram
      //   scope: 'pages_show_list,instagram_basic,instagram_content_publish,public_profile',

      // };

      const fbLoginOptions = {
        
        //Instagram
        scope: `pages_show_list,instagram_basic,
        instagram_content_publish,public_profile,
        pages_manage_metadata,pages_read_engagement,instagram_manage_comments`,

      };

      let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID, fbLoginOptions);
      //let test = this.socialAuthService.signIn('facebook-provider-id-1', fbLoginOptions);

    }else{
      Swal.fire({
        title: 'Warning',
        text: 'Ya tines vinculada esta red social a esta marca',
        icon: 'warning'
      });
    }

    
  }

  getAccountsIg() {

    this.cuentas_ig = [];

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`meta/me/accounts?access_token=${ this.access_token_long_live }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.close ();
        that.modalService.dismissAll();

        if(data.meta.data.length > 0){
          that.cuentas_ig = data.meta.data;
          for (var i = 0; i < that.cuentas_ig.length; ++i) {

            if(i==0){
              that.cuentas_ig[i].sel = true;
            }else{
              that.cuentas_ig[i].sel = false;
            }

            if(!that.cuentas_ig[i].instagram_business_account.hasOwnProperty( 'profile_picture_url' )){
              that.cuentas_ig[i].instagram_business_account.profile_picture_url = null;
            }
            
            
          }

          that.modalService.open(that.modalInstagram);

        }else{
          Swal.fire({
            title: 'Info',
            text: 'No posees cuentas de empresa',
            icon: 'info',
          });
        } 
      },
      error(msg) {
        console.log(msg);
        that.modalService.dismissAll();
        that.tratarError(msg);

      }
    });
  }

  toggleCuentaIgSelection(cuenta_id){
    //console.log(cuenta_id);

    for (var i = 0; i < this.cuentas_ig.length; ++i) {
      if(this.cuentas_ig[i].instagram_business_account.id == cuenta_id){
        this.cuentas_ig[i].sel = true;
      }else{
        this.cuentas_ig[i].sel = false;
      }
      
    }
  }


  crearRedInstagram(){

    let pagina_fb = null;

    for(var i = 0; i < this.cuentas_fb.length; ++i){
      if(this.cuentas_fb[i].sel){
        pagina_fb = this.cuentas_fb[i];
      }
    }

    let pagina_ig = null;

    for(var i = 0; i < this.cuentas_ig.length; ++i){
      if(this.cuentas_ig[i].sel){
        pagina_ig = this.cuentas_ig[i];
      }
    }
    

    if(!pagina_ig){
      Swal.fire({
        title: 'Error',
        text: 'Debe seleccionar una de sus cuentas',
        icon: 'error'
      });
    }else{

      var datos = {
        brand_id : this.red_marca,
        tipo : this.red_tipo,
        //alias : this.red_alias,
        //user : this.red_user,
        //password : this.red_password,
        meta_user_id : this.socialUser.id,
        page_id : pagina_ig.instagram_business_account.id,
        page_name : pagina_ig.instagram_business_account.username,
        //page_image : '',
        access_token : pagina_fb.access_token,
        webhook_id : pagina_fb.id,
        token : this.token_internow,
      };

      Swal.fire({
        title: 'Espere',
        text: 'Ejecutando',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;

      this.api_serv.postQuery(`redes`, datos)
      .subscribe({
        next(data : any) {
          console.log(data);

          that.signOut();
          
          that.modalService.dismissAll();
          Swal.close ();

          that.obj_marca.redes.push(data.red);

          if(that.red_tipo == 1){
            that.obj_marca.disabled_1 = true;
          }
          if(that.red_tipo == 2){
            that.obj_marca.disabled_2 = true;
          }
          if(that.red_tipo == 3){
            that.obj_marca.disabled_3 = true;
          }

          Swal.fire({
            title: 'Info',
            text: data.message,
            icon: 'info',
          });

        },
        error(msg) {
          console.log(msg);

          that.tratarError(msg);

        }
      });

    }

    
  }

  aEliminar2(tipo, redes){
    for (var i = 0; i < redes.length; ++i) {
      if(redes[i].tipo == tipo){
        this.eliminar_id = redes[i].id;
        this.eliminar();
      }
    }
    
  }

  eliminar() {

    let alias = null;
    let id = this.eliminar_id;
    let index_marca = null;
    let index_red = null;

    for (var j = 0; j < this.obj_marca.redes.length; ++j) {
      if(this.obj_marca.redes[j].id == this.eliminar_id){
        alias = this.obj_marca.redes[j].alias;
        //index_marca = i;
        index_red = j
      }
    }  
    

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea eliminar la red ${ alias }`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then( resp => {

      if ( resp.value ) {

        Swal.fire({
          title: 'Espere',
          text: 'Ejecutando',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();
    
        var that = this;
    
        this.api_serv.deleteQuery(`redes/${ id }?token=${ this.token_internow }`)
        .subscribe({
          next(data : any) {
            console.log(data);

            if(that.obj_marca.redes[index_red].tipo == 1){
              that.obj_marca.disabled_1 = false;
            }
            if(that.obj_marca.redes[index_red].tipo == 2){
              that.obj_marca.disabled_2 = false;
            }
            if(that.obj_marca.redes[index_red].tipo == 3){
              that.obj_marca.disabled_3 = false;
            }
            
            that.obj_marca.redes.splice(index_red, 1);

            that.modalService.dismissAll();
    
            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });
    
          },
          error(msg) {
            console.log(msg);
    
            that.tratarError(msg);
    
          }
        });

        
      }

    });

  }

  getCountMarcosMarca(marca_id): void {
  
    this.count_marcos_marca = 0;
    var that = this;

    this.api_serv.getQuery(`marcos/marca/${marca_id}/contador?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.count_marcos_marca = data.contador; 

        if(that.count_marcos_marca == 0){
          console.log('Consultando marcos base...');
          that.getMarcosBase();
          that.getImgPexels(that.obj_marca.servicios[0]);
        }else{
          console.log('La marca ya tiene marcos, no es necesario autogenerar');
        }

      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });
    

  }

  getImgPexels(servicio){

    let query = servicio.toLowerCase();
    this.pexelsUrl = '';
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`pexels/imagenes/marco?per_page=1&query=${ query }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        let photos = data.pexels.photos;

        if(photos.length == 3){
          that.pexelsUrl = photos[2].src;
        }else{
          that.pexelsUrl = photos[0].src;
        }
        
        //that.getMarcosBase();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  getMarcosBase(){

    this.marcos = [];
    this.marcosBase64 = [];
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`marcos_base`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.marcos = data.marcos;

        if(that.marcos.length > 0){
          that.setCanvas(that.marcos[0]);
        }/*else{
          Swal.fire({
            title: 'Warning',
            text: 'Sin marcos base.',
            icon: 'warning'
          });
        }*/

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  setCanvas(marco){
    const canvasEl: HTMLCanvasElement = this.canvas.nativeElement;
    const ctx = canvasEl.getContext('2d');

    const img_base = new Image();
    img_base.crossOrigin = 'Anonymous';

    img_base.src = marco.url_allow_origin;
    img_base.onload = () => {

      canvasEl.width = img_base.width;
      canvasEl.height = img_base.height;

      ctx.drawImage(img_base, 0, 0);

      // Obtener los datos de píxeles de la imagen
      const imageData = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height);
      const pixels = imageData.data;

      // Iterar a través de los píxeles para detectar el color X
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];

        // Rojo  (255,0,0)  #FF0000
        // Verde  (0,255,0)  #00FF00
        // Azul  (0,0,255)  #0000FF

        // Comprobar si el píxel es Rojo
        if ((red === 255 && green === 21 && blue === 21)) {
          
            // Convertir el color hexadecimal a componentes RGBA
            const { r, g, b } = this.hexToRGBA(this.obj_marca.color_a);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = r; // componente rojo
            pixels[i + 1] = g; // componente verde
            pixels[i + 2] = b; // componente azul
        }

        // Comprobar si el píxel es Verde
        if ((red === 0 && green === 255 && blue === 0)) {
          
            // Convertir el color hexadecimal a componentes RGBA
            const { r, g, b } = this.hexToRGBA(this.obj_marca.color_b);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = r; // componente rojo
            pixels[i + 1] = g; // componente verde
            pixels[i + 2] = b; // componente azul
        }

        // Comprobar si el píxel es Azul
        if ((red === 0 && green === 0 && blue === 255)) {
          
            // Convertir el color hexadecimal a componentes RGBA
            const { r, g, b } = this.hexToRGBA(this.obj_marca.color_c);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = r; // componente rojo
            pixels[i + 1] = g; // componente verde
            pixels[i + 2] = b; // componente azul
        }
      }

      // Establecer los datos de píxeles modificados en el canvas
      ctx.putImageData(imageData, 0, 0);

      const drawCircularImage = (image: HTMLImageElement, x: number, y: number, radius: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
        ctx.restore();
      };

      const drawText = (px: number, font: string, color: string, aling : any, text: string, x: number, y: number) => {
        ctx.font = px+'px '+font;
        ctx.fillStyle = color;
        ctx.textAlign = aling;
        ctx.fillText(text, x, y);
      };

      const img1 = new Image();
      img1.crossOrigin = 'Anonymous';
      img1.src = this.obj_marca.logo_allow_origin;
      img1.onload = () => {
        const x1 = marco.img1_x;
        const y1 = marco.img1_y;
        const radius1 = marco.img1_radius;

        if(marco.img1_tipo == 1){
          drawCircularImage(img1, x1, y1, radius1);
        }
        
        const img2 = new Image();
        img2.crossOrigin = 'Anonymous';
        img2.src = this.pexelsUrl;
        img2.onload = () => {
          const x2 = marco.img2_x;
          const y2 = marco.img2_y;
          const radius2 = marco.img2_radius;

          if(marco.img2_tipo == 1){
            drawCircularImage(img2, x2, y2, radius2);
          }

          drawText(marco.text1_px, marco.text1_font, marco.text1_color, marco.text1_aling, this.obj_marca.nombre, marco.text1_x, marco.text1_y);
          drawText(marco.text2_px, marco.text2_font, marco.text2_color, marco.text2_aling, 'Facebook: '+this.page_facebook, marco.text2_x, marco.text2_y);
          drawText(marco.text3_px, marco.text3_font, marco.text3_color, marco.text3_aling, 'Teléfono: +521 '+this.obj_marca.user.telefono, marco.text3_x, marco.text3_y);

          // Convertir el canvas en una imagen y mostrarla en la página
          const imgBase64 = canvasEl.toDataURL("image/png");
          //this.imgPostBase64 = img;
          this.marcosBase64.push(imgBase64);
        };
      };
    };
  }

  // Función para generar un color hexadecimal aleatorio
  getRandomHexColor() {
    return '#' + Math.floor(Math.random() * 16777215).toString(16);
  }

  // Función para convertir un color hexadecimal a componentes RGBA
  hexToRGBA(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return { r, g, b };
  }

  fixBinary (bin) {
    var length = bin.length;
    var buf = new ArrayBuffer(length);
    var arr = new Uint8Array(buf);
    for (var i = 0; i < length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return buf;
  }

  subirArchivo(imgPostBase64){

    this.loading = true;

    var png = imgPostBase64.split(',')[1];
    var binary = this.fixBinary(window.atob(png));// <-- Usamos la fn "fixBinary"
    var the_file = new Blob([binary], {type: 'image/png'});// <-- Sacamos el encode
    var imagen_firma = new File([the_file], 'imagen_firma.jpeg', { type: 'image/png' });

    //Crear el objeto FormData y agregar la imagen 
    const formData = new FormData();
    formData.append('archivo', imagen_firma);
    formData.append('brand_id', this.obj_marca.id);
    formData.append('token', this.token_internow);

    var that = this;

    this.api_serv.postQueryUpload('marcos', formData)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.loading = false;
        that.count_marcos_marca = that.count_marcos_marca + 1;
      },
      error(msg) {
        console.log(msg);
        that.loading = false;
        that.tratarError(msg);
      }
    });

  }

  cargarMarcos(){

    if(this.count_marcos_marca == 0){
      console.log('Cargando marcos...');
      for (var i = 0; i < this.marcosBase64.length; ++i) {
        this.subirArchivo(this.marcosBase64[i]);
      }
    }else{
      console.log('La marca ya tiene marcos');
    }

  }

}
