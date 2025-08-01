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
import {NgbCalendar, NgbDate, NgbDateAdapter, NgbDateParserFormatter, NgbDateStruct} from '@ng-bootstrap/ng-bootstrap';

import { PageEvent, MatPaginator } from '@angular/material/paginator';

import { LogoService } from '../../services/logo/logo.service';

declare var Conekta: any;

declare let paypal: any;

import * as moment from 'moment';


/**
 * This Service handles how the date is represented in scripts i.e. ngModel.
 */
 @Injectable()
 export class CustomAdapter extends NgbDateAdapter<string> {
 
   readonly DELIMITER = '/';
 
   fromModel(value: string | null): NgbDateStruct | null {
     if (value) {
       const date = value.split(this.DELIMITER);
       return {
         day : parseInt(date[0], 10),
         month : parseInt(date[1], 10),
         year : parseInt(date[2], 10)
       };
     }
     return null;
   }
 
   toModel(date: NgbDateStruct | null): string | null {
     return date ? date.day + this.DELIMITER + date.month + this.DELIMITER + date.year : null;
   }
 }
 
 /**
  * This Service handles how the date is rendered and parsed from keyboard i.e. in the bound input field.
  */
 @Injectable()
 export class CustomDateParserFormatter extends NgbDateParserFormatter {
 
   readonly DELIMITER = '/';
 
   parse(value: string): NgbDateStruct | null {
     if (value) {
       const date = value.split(this.DELIMITER);
       return {
         day : parseInt(date[0], 10),
         month : parseInt(date[1], 10),
         year : parseInt(date[2], 10)
       };
     }
     return null;
   }
 
   format(date: NgbDateStruct | null): string {
     return date ? date.day + this.DELIMITER + date.month + this.DELIMITER + date.year : '';
   }
 }

@Component({
  selector: 'app-store-cita-bot',
  templateUrl: './store-cita-bot.component.html',
  styleUrls: ['./store-cita-bot.component.scss'],

  // NOTE: For this example we are only providing current component, but probably
  // NOTE: you will want to provide your main App Module
  providers: [
    {provide: NgbDateAdapter, useClass: CustomAdapter},
    {provide: NgbDateParserFormatter, useClass: CustomDateParserFormatter}
  ]
})

export class StoreCitaBotComponent implements OnInit, OnDestroy {

	private data:any;
	//public loading = false;
	submitted = false;

  recordarme = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  //cliente
  telefono : any = null;
  nombre : any = null;

  costo_bot : any = null;
  estado : any = null;

  existe = false;

  cliente_id : any = null;

  token_internow = "";

  public copy: string;
  public listado: any = [];
  public listadoCopy: any = [];

  @ViewChild(MatPaginator) paginador1: MatPaginator;
  pageSize1 = 5;
  desde1 :number =0;
  hasta1 :number =5;

  myForm: FormGroup;

  accion : any = null; //0=crear 1=editar

  model1: string;

  selectObj : any = null;
  selectObjIndex : number = null;

  fechaActual = null;
  mesActualNumero = null;
  anioActual = null;

  empresa : any = '';
  cliente = null;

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
              private ngbCalendar: NgbCalendar,
              private dateAdapter: NgbDateAdapter<string>,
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

    this.crearFormulario(0);
    
  }

  ngOnInit() {
    if(this.cliente_id && this.token_internow){
      this.getCliente();
    }

    this.model1 = this.tomorrow;

  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
  }

  open(content) {
    this.modalService.open(content);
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

  get today() {
    return this.dateAdapter.toModel(this.ngbCalendar.getToday())!;
  }

  get tomorrow() {
    // Obtén la fecha actual
    var hoy = new Date();

    // Agrega un día a la fecha actual para obtener la fecha de mañana
    var manana = new Date();
    manana.setDate(hoy.getDate() + 1);

    // Obtiene el día, mes y año de la fecha de mañana
    var dia = manana.getDate();
    var mes = manana.getMonth() + 1; // Nota: JavaScript cuenta los meses desde 0
    var anno = manana.getFullYear();

    // Formatea la fecha en el formato dd/mm/aaaa
    var fechaManana = dia+'/'+mes+'/'+anno;

    return fechaManana;
  }

  setGradiente(Color_a : string = this.color_a, Color_b : string = this.color_b) : void {
    //style="background: linear-gradient(87deg, {{color_a}} 0, {{color_b}} 100%) !important;"
    const Gradiente = this.grad.nativeElement;
    //console.log(Gradiente);
    this.renderer2.setStyle(Gradiente, 'background', `linear-gradient(87deg, ${ Color_a } 0, ${ Color_b } 100%)`);
    //bg-gradient-danger
  }

  getCliente(){

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`bots_cliente/get_cliente/${ this.cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente = data.cliente;
        that.empresa = data.cliente.empresa;

        that.setGradiente(that.cliente.color_a, that.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(that.cliente.logo);

        Swal.close ();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  //accion 0=crear 1=editar
  crearFormulario(accion : number = 0) {

    this.accion = accion;
    this.myForm = this.fb.group({
      nombre  : ['', [ Validators.required, Validators.maxLength(30) ]  ],
      telefono  : ['', [ Validators.required, Validators.compose([Validators.minLength(10),Validators.maxLength(10)]), Validators.pattern('^[0-9]+$') ]  ],
      motivo  : ['', [ Validators.required, Validators.maxLength(200) ]  ],
      fecha  : ['', [ Validators.required ]  ],       
      hora  : ['', [ Validators.required ]  ],
      //hour  : ['', [ Validators.required ]  ],
      //minutes  : ['', [ Validators.required ]  ],
    }); 
    
  }

  cargarDataMyForm(){
    this.myForm.patchValue({nombre : ''});
    this.myForm.patchValue({telefono : ''});
    this.myForm.patchValue({motivo : ''});
    this.myForm.patchValue({fecha : ''});
    this.myForm.patchValue({hora : ''});

    Object.values( this.myForm.controls ).forEach( control => {
        
      if ( control instanceof FormGroup ) {
        Object.values( control.controls ).forEach( control => control.markAsUntouched() );
      } else {
        control.markAsUntouched();
      }

    });

  }

  get nombreNoValido() {
    return this.myForm.get('nombre').invalid && this.myForm.get('nombre').touched;
  }

  get telefonoNoValido() {
    return this.myForm.get('telefono').invalid && this.myForm.get('telefono').touched;
  }

  get motivoNoValido() {
    return this.myForm.get('motivo').invalid && this.myForm.get('motivo').touched;
  }

  get fechaNoValido() {
    return this.myForm.get('fecha').invalid && this.myForm.get('fecha').touched;
  }

  get horaNoValido() {
    return this.myForm.get('hora').invalid && this.myForm.get('hora').touched;
  }

  // Función para convertir la hora de 12 horas a 24 horas
  convertirHora12hA24h(hora12h: string): string {
    const [time, meridian] = hora12h.split(' ');
    let [hours, minutes] = time.split(':');

    // Eliminar cero inicial si existe
    hours = hours.replace(/^0+/, '');

    // Convertir AM/PM a 24 horas
    if (meridian === 'PM') {
      hours = (parseInt(hours, 10) + 12).toString();
    }

    // Añadir cero inicial si es necesario
    if (hours.length === 1) {
      hours = '0' + hours;
    }

    return `${hours}:${minutes}`;
  }

  convertirHora24hA12h(hora24h: string): string {
    const [hours, minutes] = hora24h.split(':');
    let formattedHours = parseInt(hours, 10);
    const meridian = formattedHours >= 12 ? 'PM' : 'AM';
    
    if (formattedHours === 0) {
      formattedHours = 12;
    } else if (formattedHours > 12) {
      formattedHours -= 12;
    }

    return `${formattedHours.toString().padStart(2, '0')}:${minutes} ${meridian}`;
  }

  guardar(c): void {
    
    if(!c.valid){ 
      Swal.fire({
        title: 'Warning',
        text: 'Fecha inválida',
        icon: 'warning'
      });
    }
    else if(!this.model1 || this.model1 == ''){ 
      Swal.fire({
        title: 'Warning',
        text: 'Seleccione un fecha',
        icon: 'warning'
      });
    }else{
      
      this.myForm.patchValue({fecha : this.model1});

      console.log( this.myForm );

      if ( this.myForm.invalid ) {

        return Object.values( this.myForm.controls ).forEach( control => {
          
          if ( control instanceof FormGroup ) {
            Object.values( control.controls ).forEach( control => control.markAsTouched() );
          } else {
            control.markAsTouched();
          }
   
        });
       
      }else{
        this.crear();
      }

    }
  }

  crear(): void {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea agendar la cita`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then( resp => {

      if ( resp.value ) {

        var datos = {
          nombre : this.myForm.value.nombre,
          telefono : this.myForm.value.telefono,
          motivo : this.myForm.value.motivo,
          fecha : this.myForm.value.fecha,
          hora : this.convertirHora24hA12h(this.myForm.value.hora),
          
        };

        Swal.fire({
          title: 'Espere',
          text: 'Ejecutando',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();

        var that = this;

        this.api_serv.postQuery(`bots_cita/${ this.cliente.id }`, datos)
        .subscribe({
          next(data : any) {
            console.log(data);

            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });

            that.cargarDataMyForm();
            that.model1 = that.tomorrow;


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
