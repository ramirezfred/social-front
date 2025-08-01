import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2 } from '@angular/core';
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

@Component({
  selector: 'app-horarios',
  templateUrl: './horarios.component.html',
  styleUrls: ['./horarios.component.scss']
})
export class HorariosComponent implements OnInit,  AfterViewInit {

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

  //horas = Array.from({ length: 24 }, (_, i) => i); // Genera un arreglo con las horas del día (0 a 23)
  //minutos = Array.from({ length: 60 }, (_, i) => i); // Genera un arreglo con los minutos del día (0 a 59)

  horas = [];
  minutos = [];

  marca_id = null;
  marca_horario = [];

  allDias = false;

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

      for (var i = 0; i <= 23; ++i) {
        this.horas.push(i.toString().padStart(2,'0'));
      }
      for (var i = 0; i <= 59; ++i) {
        this.minutos.push(i.toString().padStart(2,'0'));
      }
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
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
  }

  FilterByTermino(){
    let filteredItems = [];
    let origen = JSON.parse(JSON.stringify(this.listadoCopy));
    if(this.inputTermino != ""){
      for (var i = 0; i < this.listado.length; ++i) {
        if (this.listado[i].alias.toUpperCase().indexOf(this.inputTermino.toUpperCase())>=0) {
          filteredItems.push(this.listado[i]);
        }else if (this.listado[i].marca.nombre.toUpperCase().indexOf(this.inputTermino.toUpperCase())>=0) {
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
            for (var j = 0; j < that.listado[i].redes.length; ++j) {
              if(that.listado[i].redes.length > 0){
                primera_red = false;
              }
            }  
          }
          if(primera_red){
            that.router.navigateByUrl('/admin/redes'); 
          }
        }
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
    this.marca_id = null;
    this.marca_horario = [];
  }

  aEditar(item, index: number): void{
    this.lista = false;

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    this.marca_id = this.selectObj.id;
    this.marca_horario = this.selectObj.horario;

    this.allDias = true;
    for (var i = 0; i < this.marca_horario.length; ++i) {
      if(!this.marca_horario[i].sel){
        this.allDias = false;
      }
    }
  }

  toggleDaysSelection(){
    if(!this.allDias){
      for (var i = 0; i < this.marca_horario.length; ++i) {
        this.marca_horario[i].sel = true;
      }
    }else{
      for (var i = 0; i < this.marca_horario.length; ++i) {
        this.marca_horario[i].sel = false;
      }
    }
  }

  editar(): void {

    var datos = {
      horario : JSON.stringify(this.marca_horario),
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`marcas/horario/${ this.marca_id }`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        
        that.listado[that.selectObjIndex].horario = data.horario;
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });

        that.atras();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  

}
