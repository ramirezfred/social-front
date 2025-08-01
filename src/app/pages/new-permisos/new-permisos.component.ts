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
  selector: 'app-new-permisos',
  templateUrl: './new-permisos.component.html',
  styleUrls: ['./new-permisos.component.scss']
})
export class NewPermisosComponent implements OnInit,  AfterViewInit {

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
    this.webhook = null;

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
         
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  postSuscripcion(){
    this.webhook = null;

    Swal.fire({
      title: 'Espere',
      text: 'Generando suscripción...',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`${ this.meta_option }/post/subscribed_apps?red_id=${ this.red.id }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        
        if(!data.meta.success){
          Swal.fire({
            title: 'Error',
            text: 'Error al generar la suscripción',
            icon: 'error'
          });
        }else{
          that.getSuscripcion();
        } 
         
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  getSuscripcion(){
    this.webhook = null;

    Swal.fire({
      title: 'Espere',
      text: 'Consultando suscripción...',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.getQuery(`${ this.meta_option }/subscribed_apps?red_id=${ this.red.id }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        if(data.meta.data.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'No estás suscrito a ningún Webhook',
            icon: 'info',
          });
        }else{
          that.webhook = data.meta.data[0];
          Swal.close ();
        } 
       
      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

 

}
