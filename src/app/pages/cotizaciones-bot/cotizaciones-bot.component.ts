import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2, OnDestroy, Injectable } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormArray, NgForm, FormControl } from '@angular/forms';
import { ValidadoresService } from '../../services/validadores/validadores.service';

//Mis imports
import { HttpClient } from '@angular/common/http';
import { APIService } from '../../services/API/API.service';
import { Router, ActivatedRoute } from '@angular/router';
import Swal from 'sweetalert2';
import { SesionService } from '../../services/sesion/sesion.service';

import { DomSanitizer } from '@angular/platform-browser';

import {NgbModal, ModalDismissReasons} from '@ng-bootstrap/ng-bootstrap';

import { PageEvent, MatPaginator } from '@angular/material/paginator';

import { SearchService } from '../../services/search/search.service';
import { Subscription } from 'rxjs';

import { LogoService } from '../../services/logo/logo.service';


@Component({
  selector: 'app-cotizaciones-bot',
  templateUrl: './cotizaciones-bot.component.html',
  styleUrls: ['./cotizaciones-bot.component.scss'],

})

export class CotizacionesBotComponent implements OnInit, OnDestroy {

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
  color_a = "#dedede";
  color_b = "#4c7c94";

  selectObj : any = null;
  selectObjIndex : number = null;

  @ViewChild(MatPaginator) paginador1: MatPaginator;
  pageSize1 = 5;
  desde1 :number =0;
  hasta1 :number =5;

  inputTermino = '';
  searchSubscription : Subscription;

  cliente_id : any = null;

  token_internow = "";

  cliente = null;
  empresa : any = '';
  flag_colores = null;
  flag_stock = null;

  orden = null;
  hora = null;
  fecha = null;
  status = null;
  subtotal = null;
  iva = null;
  envio = null;
  total = null;
  detalles = [];
  nombre = null;
  telefono = null;

  selectedTab1 = true;
  selectedTab2 = false;

  model1: string;

  public listado2: any = [];
  public listadoCopy2: any = [];

  @ViewChild(MatPaginator) paginador2: MatPaginator;
  pageSize2 = 5;
  desde2 :number =0;
  hasta2 :number =5;

  months = [
    { name: 'Enero', value: 1 },
    { name: 'Febrero', value: 2 },
    { name: 'Marzo', value: 3 },
    { name: 'Abril', value: 4 },
    { name: 'Mayo', value: 5 },
    { name: 'Junio', value: 6 },
    { name: 'Julio', value: 7 },
    { name: 'Agosto', value: 8 },
    { name: 'Septiembre', value: 9 },
    { name: 'Octubre', value: 10 },
    { name: 'Noviembre', value: 11 },
    { name: 'Diciembre', value: 12 }
  ];

  years = [];

  selectedMonth: number;
  selectedYear: number;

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
              private logo_serv: LogoService,
    )
  {
    this.activatedRoute.params.subscribe( params => {
      console.log( params['cliente_id'] );

      this.cliente_id = params['cliente_id'];
      this.token_internow = params['token'];

    });

    //this.color_a = this.sesion_serv.getColorA();
    //this.color_b = this.sesion_serv.getColorB();

    var fecha = new Date();
    //var fecha = Date.now();
    //this.selectedDay = fecha.getDate();
    this.selectedMonth = fecha.getMonth() + 1;
    this.selectedYear = fecha.getFullYear();

    this.years.push(this.selectedYear);
    for (var i = 1; i < 3; i++) {
      this.years.push(this.selectedYear - i);
    }
    
  }

  ngOnInit() {

    if(this.cliente_id && this.token_internow){
      this.getLista();
      this.initFinalizados();
    }

  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
  }

  open(content) {
    this.modalService.open(content);
  }

  //Abrir modal larga
  open2(content) {
    this.modalService.open(content, { size: 'lg', backdrop: 'static', keyboard: false});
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

  rebootPag2(){
    this.desde2 = 0;
    this.hasta2 = 5;
    this.paginador2.firstPage();
  }

  cambiarpagina2(e:PageEvent){
    //console.log(e);
    this.desde2 = e.pageIndex * e.pageSize;
    this.hasta2 = this.desde2 + e.pageSize;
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

      //this.router.navigateByUrl('/login');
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

  selectTab(index){
    if(index == 1){
      this.selectedTab1 = true;
      this.selectedTab2 = false;
    }else if(index == 2){
      this.selectedTab1 = false;
      this.selectedTab2 = true;
    }
  }

  getLista(){

    this.listado = [];
    this.listadoCopy = [];

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`cotizaciones/mis_cotizaciones/curso/${ this.cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente = data.cliente;
        that.empresa = data.cliente.empresa;
        that.flag_colores = data.cliente.flag_colores;
        that.flag_stock = data.cliente.flag_stock;

        that.setGradiente(that.cliente.color_a, that.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(that.cliente.logo);

        that.listado = data.cotizaciones;
        that.listadoCopy = that.listado;
        that.rebootPag1();
        Swal.close ();

        if(that.listado.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'Actualmente no tienes cotizaciones en curso.',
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

  atras(): void {
    //this.setGradiente(this.color_a, this.color_b);
    this.lista = true;
    this.accion = null;
    this.selectObj = null;
    this.selectObjIndex = null;

    this.ressetDestalles();
  }

  ressetDestalles(){
    this.orden = null;
    this.hora = null;
    this.fecha = null;
    this.status = null;
    this.subtotal = null;
    this.iva = null;
    this.envio = null;
    this.total = null;
    this.detalles = [];
    this.nombre = null;
    this.telefono = null;
  }

  ver(item, index: number): void {
    this.lista = false;

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    this.orden = this.selectObj.orden;
    this.hora = this.selectObj.created_at;
    this.fecha = this.selectObj.created_at;
    this.status = this.selectObj.status;
    this.subtotal = this.selectObj.subtotal;
    this.iva = this.selectObj.iva;
    this.envio = this.selectObj.envio;
    this.total = this.selectObj.total;
    this.detalles = this.selectObj.gastos;
    this.nombre = this.selectObj.cliente;
    this.telefono = this.selectObj.telefono;
  }

  finalizar( item, index: number ) {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea finalizar la cotización ${ item.orden }`,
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

        var datos = {
          token : this.token_internow,
        };
    
        var that = this;
    
        this.api_serv.putQuery(`cotizaciones/finalizar/${ item.id }`,datos)
        .subscribe({
          next(data : any) {
            console.log(data);
            
            that.listado.splice(index, 1);
    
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

    });

  }

  cancelar( item, index: number ) {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea cancelar la cotización ${ item.orden }`,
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

        var datos = {
          token : this.token_internow,
        };
    
        var that = this;
    
        this.api_serv.putQuery(`cotizaciones/cancelar/${ item.id }`,datos)
        .subscribe({
          next(data : any) {
            console.log(data);
            
            that.listado.splice(index, 1);
    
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

    });

  }

  pdf (item){

    var objeto_window_referencia;
    var configuracion_ventana = "menubar=yes,location=yes,resizable=yes,scrollbars=yes,status=yes";
    objeto_window_referencia = window.open(item.pdf, "PDF", configuracion_ventana);

  }

  initFinalizados(): void {
          
      const mes = this.selectedMonth;
      const anio = this.selectedYear;

      this.listado2 = [];
      this.listadoCopy2 = [];
    
      var datos = {};

      var that = this;

      this.api_serv.getQuery(`cotizaciones/mis_cotizaciones/finalizados/${ this.cliente_id }?mes=${ mes }&anio=${ anio }&token=${ this.token_internow }`)
      .subscribe({
        next(data : any) {
          console.log(data);

          // that.cliente = data.cliente;
          // that.empresa = data.cliente.empresa;
          // that.flag_colores = data.cliente.flag_colores;
          // that.flag_stock = data.cliente.flag_stock;

          that.listado2 = data.cotizaciones;

          for (var i = 0; i < that.listado2.length; ++i) {
            if(that.listado2[i].status == 1){
              that.listado2[i].estado = 'En curso';
            }else if(that.listado2[i].status == 2){
              that.listado2[i].estado = 'Finalizado';
            }else if(that.listado2[i].status == 3){
              that.listado2[i].estado = 'Cancelado';
            }else{
              that.listado2[i].estado = '';
            }
          }

          that.listadoCopy2 = that.listado2;
          that.rebootPag2();

        },
        error(msg) {
          console.log(msg);
          that.tratarError(msg);
        }
      });

    
  }  

  getFinalizados(): void {
    
    const mes = this.selectedMonth;
    const anio = this.selectedYear;

    this.listado2 = [];
    this.listadoCopy2 = [];

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`cotizaciones/mis_cotizaciones/finalizados/${ this.cliente_id }?mes=${ mes }&anio=${ anio }&token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        // that.cliente = data.cliente;
        // that.empresa = data.cliente.empresa;
        // that.flag_colores = data.cliente.flag_colores;
        // that.flag_stock = data.cliente.flag_stock;

        that.listado2 = data.cotizaciones;

        for (var i = 0; i < that.listado2.length; ++i) {
          if(that.listado2[i].status == 1){
            that.listado2[i].estado = 'En curso';
          }else if(that.listado2[i].status == 2){
            that.listado2[i].estado = 'Finalizado';
          }else if(that.listado2[i].status == 3){
            that.listado2[i].estado = 'Cancelado';
          }else{
            that.listado2[i].estado = '';
          }
        }

        that.listadoCopy2 = that.listado2;
        that.rebootPag2();
        Swal.close ();

        if(that.listado2.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'No tienes cotizaciones Finalizadas/Canceladas en esta fecha.',
            icon: 'info',
          });
        }

        console.log(that.listado2);

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

}
