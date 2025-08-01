import { Component, OnInit, OnDestroy, AfterViewInit, ElementRef, ViewChild, Renderer2 } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormArray, NgForm } from '@angular/forms';
import { ValidadoresService } from '../../services/validadores/validadores.service';
import { APIService } from '../../services/API/API.service';
import Swal from 'sweetalert2';
import { DomSanitizer } from '@angular/platform-browser';

import { HttpClient, HttpHeaders } from '@angular/common/http';
import { SesionService } from '../../services/sesion/sesion.service';

import { PageEvent, MatPaginator } from '@angular/material/paginator';

import { SearchService } from '../../services/search/search.service';
import { Subscription } from 'rxjs';

import {NgbModal, ModalDismissReasons} from '@ng-bootstrap/ng-bootstrap';

import { Router } from '@angular/router';

import {
  SocialAuthService,
  FacebookLoginProvider,
  SocialUser,
} from 'angularx-social-login';

@Component({
  selector: 'app-redes',
  templateUrl: './redes.component.html',
  styleUrls: ['./redes.component.scss']
})
export class RedesComponent implements OnInit, OnDestroy,  AfterViewInit {

  public copy: string;

  public listado: any = [];
  public listadoCopy: any = [];

  public previsualizacion: string;
  public archivos: any = [];
  public loading: boolean;

  lista = true;

  myForm: FormGroup;

  accion : any = null; //0=crear 1=editar

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#f5365c";
  color_b = "#f56036";

  selectObj : any = null;
  selectObjIndex : number = null;

  @ViewChild(MatPaginator) paginador1: MatPaginator;
  pageSize1 = 5;
  desde1 :number =0;
  hasta1 :number =5;

  inputTermino = '';
  searchSubscription : Subscription;

  public user_email: string = '';
  public user_id: number = null;

  marcas = [];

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

  meta_option = 'meta'; //produccion
  //meta_option = 'meta_sandbox'; //sandbox

  constructor(private fb: FormBuilder,
              private validadores_serv: ValidadoresService,
              private api_serv: APIService,
              private sanitizer: DomSanitizer,
              private http: HttpClient,
              private renderer2: Renderer2,
              private sesion_serv: SesionService,
              private search_serv: SearchService,
              private modalService: NgbModal,
              private router: Router,
              private socialAuthService: SocialAuthService,
    ) {

      this.color_a = this.sesion_serv.getColorA();
      this.color_b = this.sesion_serv.getColorB();
     }

  ngOnInit() {
    this.user_email = this.sesion_serv.getUserEmail();
    this.user_id = this.sesion_serv.getUserId();

    this.searchSubscription = this.search_serv.buscar$.subscribe( termino => {
      this.inputTermino = termino;
      this.FilterByTermino();
      //console.log(termino);
    });
    
    this.getLista();
    this.getMarcas();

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

  FilterByTermino(){
    let filteredItems = [];
    let origen = JSON.parse(JSON.stringify(this.listadoCopy));
    if(this.inputTermino != ""){
      for (var i = 0; i < this.listado.length; ++i) {
        if (this.listado[i].nombre.toUpperCase().indexOf(this.inputTermino.toUpperCase())>=0) {
          filteredItems.push(this.listado[i]);
        }
      }
    }else{
      filteredItems = origen;
    }

    this.listado = filteredItems;
    this.rebootPag1();
    //console.log(this.listado);
    
 }

  rebootPag1(){
    this.desde1 = 0;
    this.hasta1 = 5;
    this.paginador1.firstPage();
  }

  cambiarpagina1(e:PageEvent){
    //console.log(e);
    this.desde1 = e.pageIndex * e.pageSize;
    this.hasta1 = this.desde1 + e.pageSize;
    //console.log(this.desde1);
    //console.log(this.hasta1);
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
  }

  
  getLista() {

    this.listado = [];
    this.listadoCopy = [];

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`marcas/${ this.user_id }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.listado = data.marcas;
        that.listadoCopy = that.listado;
        that.rebootPag1();
        Swal.close ();

        if(that.listado.length == 0){
          that.router.navigateByUrl('/admin/marcas');
        }else{
          let primera_red = true;
          for (var i = 0; i < that.listado.length; ++i) {
            that.listado[i].disabled_1 = false;
            that.listado[i].disabled_2 = false;
            that.listado[i].disabled_3 = false;
            for (var j = 0; j < that.listado[i].redes.length; ++j) {
              if(that.listado[i].redes.length > 0){
                primera_red = false;
              }

              if(that.listado[i].redes[j].tipo == 1){
                that.listado[i].disabled_1 = true;
              }
              if(that.listado[i].redes[j].tipo == 2){
                that.listado[i].disabled_2 = true;
              }
              if(that.listado[i].redes[j].tipo == 3){
                that.listado[i].disabled_3 = true;
              }
            }  
          }
          if(primera_red){
            that.primerRegistro();  
          }
          
        }
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  primerRegistro(){
    Swal.fire({
      title: 'Info',
      text: `Vincula tu primera Red Social para comenzar a disfrutar de nuestros servicios.`,
      icon: 'info',
      showConfirmButton: true,
      //showCancelButton: true
    }).then( resp => {

      if ( resp.value ) {
        //this.aCrear(this.modalRed,this.listado[0],1);
      }

    });
  }

  getMarcas() {

    this.marcas = [];
    var that = this;

    this.api_serv.getQuery(`marcas/${ this.user_id }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.marcas = data.marcas;
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  atras(): void {
    //this.setGradiente(this.color_a, this.color_b);
    this.lista = true;
    this.accion = null;
    this.selectObj = null;
    this.selectObjIndex = null;
  }

  aCrear(content, marca, tipo): void {
    this.accion = 0; 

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
      this.modalService.open(content);
    }else{
      Swal.fire({
        title: 'Warning',
        text: 'Ya tines vinculada esta red social a esta marca',
        icon: 'warning'
      });
    }
    

  }

  aEditar(content, item, index: number): void {

    this.accion = 1;

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    this.red_marca = this.selectObj.id;
    this.red_tipo = this.selectObj.tipo;
    this.red_alias = this.selectObj.alias;
    this.red_user = this.selectObj.user;
    this.red_password = '';
    this.red_password2 = '';

    this.modalService.open(content);

  }

  crear(forma : NgForm){
    if(forma.invalid){

      Object.values( forma.controls ).forEach( control => {
        control.markAsTouched();
      });

      return;

    }else{

      if(this.red_password !== this.red_password2){
        Swal.fire({
          title: 'Error',
          text: 'Los passwords no coinciden',
          icon: 'error'
        });
      }else{

        var datos = {
          brand_id : this.red_marca,
          tipo : this.red_tipo,
          alias : this.red_alias,
          user : this.red_user,
          password : this.red_password,
          user_id : this.user_id,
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
            
            that.modalService.dismissAll();
            Swal.close ();

            let primera_red = true;
            for (var i = 0; i < that.listado.length; ++i) {
              for (var j = 0; j < that.listado[i].redes.length; ++j) {
                if(that.listado[i].redes.length > 0){
                  primera_red = false;
                }
              }  
            }

            if(primera_red){
              that.router.navigateByUrl('/admin/horarios');
            }else{

              for (var i = 0; i < that.listado.length; ++i) {
                if(that.listado[i].id == that.red_marca){
                  that.listado[i].redes.push(data.red);

                  if(that.red_tipo == 1){
                    that.listado[i].disabled_1 = true;
                  }
                  if(that.red_tipo == 2){
                    that.listado[i].disabled_2 = true;
                  }
                  if(that.red_tipo == 3){
                    that.listado[i].disabled_3 = true;
                  }

                } 
              }

              Swal.fire({
                title: 'Info',
                text: data.message,
                icon: 'info',
              });

              that.atras();
            }

          },
          error(msg) {
            console.log(msg);

            that.tratarError(msg);

          }
        });

      }

    }
  }

  aEliminar(redes){
    this.eliminar_id = null;
    this.redes = redes;
    this.modalService.open(this.modalEliminar);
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

    for (var i = 0; i < this.listado.length; ++i) {
      for (var j = 0; j < this.listado[i].redes.length; ++j) {
        if(this.listado[i].redes[j].id == this.eliminar_id){
          alias = this.listado[i].redes[j].alias;
          index_marca = i;
          index_red = j
        }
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
    
        this.api_serv.deleteQuery(`redes/${ id }`)
        .subscribe({
          next(data : any) {
            console.log(data);

            if(that.listado[index_marca].redes[index_red].tipo == 1){
              that.listado[index_marca].disabled_1 = false;
            }
            if(that.listado[index_marca].redes[index_red].tipo == 2){
              that.listado[index_marca].disabled_2 = false;
            }
            if(that.listado[index_marca].redes[index_red].tipo == 3){
              that.listado[index_marca].disabled_3 = false;
            }
            
            that.listado[index_marca].redes.splice(index_red, 1);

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

  aPlanificar(){
    this.router.navigateByUrl('/admin/horarios');
  }

  loginWithFacebook(marca, tipo): void {

    this.tipo_login = 1;

    this.accion = 0; 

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

      const fbLoginOptions = {

        //Facebook
        scope: `pages_show_list,pages_manage_posts,
        pages_read_engagement,public_profile,
        pages_manage_metadata,pages_manage_engagement,pages_read_user_content`,
     
      };

      let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID, fbLoginOptions);
      //let test = this.socialAuthService.signIn('facebook-provider-id-2', fbLoginOptions);
      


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

  accounts(){

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    let url = 'https://graph.facebook.com/'+this.socialUser.id+'/accounts?access_token='+this.socialUser.authToken;

    var that = this;

    this.http.get(url)
    .subscribe({
      next(data : any) {
        console.log(data);
        if(data){
          if(data.data.length > 0){
            console.log('set de cuentas');
            that.cuentas_fb = data.data;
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

            Swal.close();
            that.modalService.open(that.modalFacebook);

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

    //this.api_serv.getQuery(`meta/access_token_long_live?access_token=${ this.socialUser.authToken }`)
    this.api_serv.getQuery(`${ this.meta_option }/access_token_long_live?access_token=${ this.socialUser.authToken }`)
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

    //this.api_serv.getQuery(`meta/accounts?user_id=${ this.socialUser.id }&access_token=${ this.access_token_long_live }`)
    this.api_serv.getQuery(`${ this.meta_option }/accounts?user_id=${ this.socialUser.id }&access_token=${ this.access_token_long_live }`)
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

          let primera_red = true;
          for (var i = 0; i < that.listado.length; ++i) {
            for (var j = 0; j < that.listado[i].redes.length; ++j) {
              if(that.listado[i].redes.length > 0){
                primera_red = false;
              }
            }  
          }

          if(primera_red){
            that.router.navigateByUrl('/admin/horarios');
          }else{

            for (var i = 0; i < that.listado.length; ++i) {
              if(that.listado[i].id == that.red_marca){
                that.listado[i].redes.push(data.red);

                if(that.red_tipo == 1){
                  that.listado[i].disabled_1 = true;
                }
                if(that.red_tipo == 2){
                  that.listado[i].disabled_2 = true;
                }
                if(that.red_tipo == 3){
                  that.listado[i].disabled_3 = true;
                }

              } 
            }

            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });

            that.atras();
          }

        },
        error(msg) {
          console.log(msg);

          that.tratarError(msg);

        }
      });

    }

    
  }

  loginWithInstagram(marca, tipo): void {

    this.tipo_login = 2;

    this.accion = 0; 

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

      const fbLoginOptions = {
        
        //Instagram
        scope: `pages_show_list,instagram_basic,
        instagram_content_publish,public_profile,
        pages_manage_metadata,pages_read_engagement,instagram_manage_comments`,

      };

      let test = this.socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID, fbLoginOptions);
      //let test = this.socialAuthService.signIn('facebook-provider-id-2', fbLoginOptions);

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

    //this.api_serv.getQuery(`meta/me/accounts?access_token=${ this.access_token_long_live }`)
    this.api_serv.getQuery(`${ this.meta_option }/me/accounts?access_token=${ this.access_token_long_live }`)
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

          let primera_red = true;
          for (var i = 0; i < that.listado.length; ++i) {
            for (var j = 0; j < that.listado[i].redes.length; ++j) {
              if(that.listado[i].redes.length > 0){
                primera_red = false;
              }
            }  
          }

          if(primera_red){
            that.router.navigateByUrl('/admin/horarios');
          }else{

            for (var i = 0; i < that.listado.length; ++i) {
              if(that.listado[i].id == that.red_marca){
                that.listado[i].redes.push(data.red);

                if(that.red_tipo == 1){
                  that.listado[i].disabled_1 = true;
                }
                if(that.red_tipo == 2){
                  that.listado[i].disabled_2 = true;
                }
                if(that.red_tipo == 3){
                  that.listado[i].disabled_3 = true;
                }

              } 
            }

            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });

            that.atras();
          }

        },
        error(msg) {
          console.log(msg);

          that.tratarError(msg);

        }
      });

    }

    
  }
  

}
