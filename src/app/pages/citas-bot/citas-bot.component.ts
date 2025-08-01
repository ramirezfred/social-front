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
  selector: 'app-citas-bot',
  templateUrl: './citas-bot.component.html',
  styleUrls: ['./citas-bot.component.scss'],

  // NOTE: For this example we are only providing current component, but probably
  // NOTE: you will want to provide your main App Module
  providers: [
    {provide: NgbDateAdapter, useClass: CustomAdapter},
    {provide: NgbDateParserFormatter, useClass: CustomDateParserFormatter}
  ]
})

export class CitasBotComponent implements OnInit, OnDestroy {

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

  week: any = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo"
  ];


  monthSelect: any[];
  dateSelect: any;
  dateValue: any;

  citas = [];

  flag = 1;

  myForm: FormGroup;

  accion : any = null; //0=crear 1=editar

  model1: string;

  selectObj : any = null;
  selectObjIndex : number = null;

  fechaActual = null;
  mesActualNumero = null;
  anioActual = null;

  empresa : any = '';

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
    
  }

  ngOnInit() {
    if(this.cliente_id && this.token_internow){
      //this.getCitasCliente(this.cliente_id);

      // Obtener el objeto moment de la fecha y hora actuales
      this.fechaActual = moment();

      // Obtener el número del mes actual (enero es 0, febrero es 1, ..., diciembre es 11)
      this.mesActualNumero = this.fechaActual.month() + 1;

      // Obtener el año actual
      this.anioActual = this.fechaActual.year();

      this.getDaysFromDate(this.mesActualNumero, this.anioActual);

    }

    this.model1 = this.today;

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

  setGradiente(Color_a : string = this.color_a, Color_b : string = this.color_b) : void {
    //style="background: linear-gradient(87deg, {{color_a}} 0, {{color_b}} 100%) !important;"
    const Gradiente = this.grad.nativeElement;
    //console.log(Gradiente);
    this.renderer2.setStyle(Gradiente, 'background', `linear-gradient(87deg, ${ Color_a } 0, ${ Color_b } 100%)`);
    //bg-gradient-danger
  }

  getCitasCliente(cliente_id){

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

    this.api_serv.getQuery(`bots_cita/mis_citas/${ cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.listado = data.citas;
        that.listadoCopy = that.listado;
        //that.rebootPag1();
        Swal.close ();

        if(that.listado.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'Actualmente no tienes citas programadas en tu agenda.',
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

  getAgenda (cliente_id,month,year) {

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`bots_cita/mis_citas/${ cliente_id }/filter_mes?month=${ month }&year=${ year }&token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.close ();

        that.empresa = data.cliente.empresa;

        var agenda = data.agenda;

        for (var i = 0; i < agenda.length; ++i) {
          for (var j = 0; j < that.monthSelect.length; ++j) {
            if(agenda[i].dia == that.monthSelect[j].value){
              that.monthSelect[j].citas = agenda[i].citas;
            }
          }
        }

        that.setGradiente(data.cliente.color_a, data.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(data.cliente.logo);

        console.log(that.monthSelect);
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  getDaysFromDate(month, year) {

    //const startDate = moment.utc(`${year}/${month}/01`)
    const startDate = moment(`${year}/${month}/01`)
    const endDate = startDate.clone().endOf('month')
    this.dateSelect = startDate;

    const diffDays = endDate.diff(startDate, 'days', true)
    const numberDays = Math.round(diffDays);

    const arrayDays = Object.keys([...Array(numberDays)]).map((a: any) => {
      a = parseInt(a) + 1;
      const dayObject = moment(`${year}-${month}-${a}`);
      return {
        name: dayObject.format("dddd"),
        value: a,
        indexWeek: dayObject.isoWeekday(),
        citas: [],
      };
    });

    this.monthSelect = arrayDays;

    this.getAgenda(this.cliente_id,month,year);

  }

  changeMonth(flag) {

    this.citas = [];

    if (flag < 0) {
      const prevDate = this.dateSelect.clone().subtract(1, "month");
      this.getDaysFromDate(prevDate.format("MM"), prevDate.format("YYYY"));
    } else {
      const nextDate = this.dateSelect.clone().add(1, "month");
      this.getDaysFromDate(nextDate.format("MM"), nextDate.format("YYYY"));
    }
  }

  clickDay(day) {
    const monthYear = this.dateSelect.format('YYYY-MM')
    const parse = `${monthYear}-${day.value}`
    const objectDate = moment(parse)
    this.dateValue = objectDate;

    this.citas = day.citas;

  }

  clickCita(cita,index: number) {
    this.flag = 2;
    this.aEditar(cita,index);
  }

  atras() {
    this.flag = 1;
    this.selectObj = null;
    this.selectObjIndex = null;
    this.accion = null;
  }

  //accion 0=crear 1=editar
  crearFormulario(accion : number = 0) {

    if (accion == 0) {

      // Gradiente original
      // #f5365c 0, #f56036 100%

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
    
    }else{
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

  aEditar(item, index: number): void {
    this.crearFormulario(1);

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    //this.myForm.patchValue({fecha : this.selectObj.fecha});
    this.myForm.patchValue({nombre : this.selectObj.nombre});
    this.myForm.patchValue({telefono : this.selectObj.telefono});
    this.myForm.patchValue({motivo : this.selectObj.motivo});
    //this.myForm.patchValue({hora : this.selectObj.hour+':'+this.selectObj.minutes});
    this.myForm.patchValue({hora : this.convertirHora12hA24h(this.selectObj.hora)});

    this.model1 = this.selectObj.fecha;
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
        if (this.accion == 0) {
          //this.crear();
        }else if (this.accion == 1) {

          this.editar();
          
        }
      }

    }
  }

  editar(): void {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea editar la cita`,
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

        this.api_serv.putQuery(`bots_cita/${ this.selectObj.id }`, datos)
        .subscribe({
          next(data : any) {
            console.log(data);

            /*for (var i = 0; i < that.citas.length; ++i) {
              if(that.citas[i].id == that.selectObj.id){
                that.citas[i].nombre = data.cita.nombre;
                that.citas[i].telefono = data.cita.telefono;
                that.citas[i].motivo = data.cita.motivo;
                that.citas[i].fecha = data.cita.fecha;
                that.citas[i].day = data.cita.day;
                that.citas[i].month = data.cita.month;
                that.citas[i].year = data.cita.year;
                that.citas[i].hora = data.cita.hora;
                that.citas[i].hour = data.cita.hour;
                that.citas[i].minutes = data.cita.minutes;
                that.citas[i].status_sms = data.cita.status_sms;
              }
            }*/

            that.getDaysFromDate(that.mesActualNumero, that.anioActual);

            that.citas = [];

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

  eliminar( item, index: number ) {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea eliminar la cita`,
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
    
        this.api_serv.deleteQuery(`bots_cita/${ this.selectObj.id }`)
        .subscribe({
          next(data : any) {
            console.log(data);
            
            //that.citas.splice(index, 1);
            that.getDaysFromDate(that.mesActualNumero, that.anioActual);
    
            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });

            that.citas = [];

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



}
