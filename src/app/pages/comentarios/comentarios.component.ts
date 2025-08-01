import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2 } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormArray, NgForm, FormControl } from '@angular/forms';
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

@Component({
  selector: 'app-comentarios',
  templateUrl: './comentarios.component.html',
  styleUrls: ['./comentarios.component.scss']
})
export class ComentariosComponent implements OnInit,  AfterViewInit {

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
  public user_telefono: string = '';

  service_description = '';
  servicios = [];

  imagen : any = null;

  imagenes = [];
  imgPostBase64 = null;

  texto = '';
  generado = false;

  link_archivo = null;

  @ViewChild('canvas') canvas: ElementRef;

  resized = null;

  red = null;
  webhook = null;

  card = 1;
  posts = [];
  comments = [];
  post_id = null;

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
    ) {

      this.color_a = this.sesion_serv.getColorA();
      this.color_b = this.sesion_serv.getColorB();

     }

  ngOnInit() {
    this.user_email = this.sesion_serv.getUserEmail();
    this.user_id = this.sesion_serv.getUserId();
    this.user_telefono = this.sesion_serv.getUserTelefono();

    this.searchSubscription = this.search_serv.buscar$.subscribe( termino => {
      this.inputTermino = termino;
      //this.FilterByTermino();
      //console.log(termino);
    });
    
    this.getLista();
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
  }

  getLista() {

    this.listado = [];
    this.listadoCopy = [];
    this.red = null;
    this.posts = [];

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

        //precargar la red facebook
        for (var i = 0; i < that.listado.length; ++i) {
          if(i == 0){
            for (var j = 0; j < that.listado[i].redes.length; ++j) {
              if(that.listado[i].redes[j].tipo == 1){
                that.red = that.listado[i].redes[j];
              }
            }
          }
        }

        that.listadoCopy = that.listado;
        Swal.close (); 

        if(that.red != null){
          that.getPostsP();
        }else {
          Swal.fire({
            title: 'Info',
            text: 'Vincula una red social',
            icon: 'info',
            //showCancelButton: true,
            confirmButtonText: 'OK'
          }).then((result) => {
            if (result.isConfirmed) {
              that.router.navigateByUrl('/admin/redes');
            }
          });
        }
         
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
        
    });
  }

  getPostsP(){
    this.posts = [];

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`${ this.meta_option }/feed?red_id=${ this.red.id }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        if(data.meta.data.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'No tienes posts publicados',
            icon: 'info',
          });
        }else{

          for (var i = 0; i < data.meta.data.length; ++i) {

            if(i<4){
              that.posts.push(data.meta.data[i]);
            }
            
          }

          Swal.close ();
        } 
       
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  getComments(item, i){
    this.comments = [];
    this.post_id = item.id;

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`${ this.meta_option }/comments?red_id=${ this.red.id }&post_id=${ item.id }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        if(data.meta.data.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'El post no tiene comentarios',
            icon: 'info',
          });
        }else{

          that.comments = data.meta.data;
          that.card = 2;
          Swal.close ();
        } 
       
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  atras(){
    this.card = 1;
    this.post_id = null;
  }

  cargarPost(){
    this.verPost(this.post_id);
  }

  verPost(post_id){
    var objeto_window_referencia;
    var configuracion_ventana = "menubar=yes,location=yes,resizable=yes,scrollbars=yes,status=yes";

    var link = '';

    link = 'https://www.facebook.com/'+post_id;

    objeto_window_referencia = window.open(link, configuracion_ventana);
  }

  postComments(item, i){
    Swal.fire({
        title: 'Ingrese su comentario',
        input: 'textarea',
        inputPlaceholder: 'Escribe tu comentario aquí',
        inputAttributes: {
          'aria-label': 'Message'
        },
        showCancelButton: true,
        confirmButtonText: 'Enviar',
        cancelButtonText: 'Cancelar',
        allowOutsideClick: false,
        inputValidator: (value) => {
          if (!value) {
            return 'Debes ingresar un comentario';
          }
        }
      }).then((result) => {
        if (result.isConfirmed) {
          // Swal.fire({
          //   title: 'Comentario enviado',
          //   text: `Tu comentario es: ${result.value}`,
          //   icon: 'success'
          // });

          Swal.fire({
            title: 'Espere',
            text: 'Creando comentario',
            icon: 'info',
            allowOutsideClick: false
          });
          Swal.showLoading();

          var that = this;

          //quitar acentos
          let mensaje = result.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

          var datos= {
            red_id: this.red.id,
            comment_id: item.id,
            message: mensaje
          };

          //this.api_serv.getQuery(`meta_sandbox/post/comments?red_id=${ this.red.id }&comment_id=${ item.id }&message=${ result.value }`)
          this.api_serv.postQuery(`${ this.meta_option }/comments`,datos)
          .subscribe({
            next(data : any) {
              console.log(data);

              if(data.meta.id){
                Swal.fire({
                  title: 'Info',
                  text: 'Comentario creado exitosamente',
                  icon: 'info',
                });
              }else{

                Swal.fire({
                  title: 'Error',
                  text: 'Error al crear el comentario',
                  icon: 'error'
                });
                
              } 
             
            },
            error(msg) {
              console.log(msg);

              that.tratarError(msg);

            }
          });

        }
      });
  }

 

}
