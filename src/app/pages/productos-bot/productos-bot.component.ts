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

import { SearchService } from '../../services/search/search.service';
import { Subscription } from 'rxjs';

import { LogoService } from '../../services/logo/logo.service';

@Component({
  selector: 'app-productos-bot',
  templateUrl: './productos-bot.component.html',
  styleUrls: ['./productos-bot.component.scss'],
})

export class ProductosBotComponent implements OnInit, OnDestroy {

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

  colores = [];

  color = {
    id:null,
    nombre:null,
    status:1,
    tipos:[],
   };

  tipo = {
    id:null,
    nombre:null,
    precio:null,
    status:1,
    stock:null,
  };

  selectImg : any = null;
  selectImgIndex : number = null;
  selectImgUrl = '';

  imagenes = [];
  imgPostBase64 = null;
  @ViewChild('fileInputSlider') fileInputSlider: ElementRef;

  noImage = 'data:image/png;base64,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';

  cliente = null;
  empresa : any = '';
  flag_colores = null;
  flag_stock = null;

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
    this.crearFormulario(0);
    this.crearListenersForm();
    
  }

  ngOnInit() {
    if(this.cliente_id && this.token_internow){
      this.getLista();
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

    this.api_serv.getQuery(`productos/mis_productos/${ this.cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente = data.cliente;
        that.empresa = data.cliente.empresa;
        that.flag_colores = data.cliente.flag_colores;
        //if(!that.flag_colores){that.flag_colores = '0'};
        //that.flag_colores.toString();
        that.flag_stock = data.cliente.flag_stock;

        that.setGradiente(that.cliente.color_a, that.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(that.cliente.logo);

        for (var i = 0; i < data.productos; ++i) {
          data.productos[i].status = (data.productos[i].status==1)?true:false;
        }

        that.listado = data.productos;
        that.listadoCopy = that.listado;
        that.rebootPag1();
        Swal.close ();

        if(that.listado.length == 0){
          Swal.fire({
            title: 'Info',
            text: 'Actualmente no tienes productos registrados.',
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

  //accion 0=crear 1=editar
  crearFormulario(accion : number = 0) {

    if (accion == 0) {

      // Gradiente original
      // #f5365c 0, #f56036 100%

      this.accion = accion;

      this.myForm = this.fb.group({
        nombre  : ['', [ Validators.required, Validators.minLength(3) ]  ],       
        url  : [''],
        descripcion  : [''],
        precio  : [null],
        stock  : [null],
      });

    }else{
      this.accion = accion;
      
      this.myForm = this.fb.group({
        nombre  : ['', [ Validators.required, Validators.minLength(3) ]  ],       
        url  : [''],
        descripcion  : [''],
        precio  : [null],
        stock  : [null],
      });

    }
    
  }

  crearListenersForm(){
    this.myForm.get('precio').valueChanges.subscribe( valor => {
      if(this.flag_colores === 0){
        this.colores[0].tipos[0].precio = valor;
      }
    });

    this.myForm.get('stock').valueChanges.subscribe( valor => {
      if(this.flag_colores === 0 && this.flag_stock === 1){
        this.colores[0].tipos[0].stock = valor;
      }
    });
  }

  get nombreNoValido() {
    return this.myForm.get('nombre').invalid && this.myForm.get('nombre').touched
  }

  get descripcionNoValido() {
    return this.myForm.get('descripcion').invalid && this.myForm.get('descripcion').touched
  }

  get precioNoValido() {
    return this.myForm.get('precio').invalid && this.myForm.get('precio').touched
  }

  get stockNoValido() {
    return this.myForm.get('stock').invalid && this.myForm.get('stock').touched
  }

  atras(): void {
    //this.setGradiente(this.color_a, this.color_b);
    this.lista = true;
    this.accion = null;
    this.selectObj = null;
    this.selectObjIndex = null;
  }

  aCrear(): void {

    var that = this;

    const swalWithBootstrapButtons = Swal.mixin({
      customClass: {
        confirmButton: 'btn btn-success',
        cancelButton: 'btn btn-danger'
      },
      buttonsStyling: false
    });

    if(this.flag_colores === null){

      swalWithBootstrapButtons.fire({
        //title: 'Are you sure?',
        text: "Indique si desea incluir Tallas y Colores en sus productos.",
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Si',
        cancelButtonText: 'No',
        reverseButtons: true
      }).then((result) => {
        if (result.isConfirmed) {
          // swalWithBootstrapButtons.fire(
          //   'Deleted!',
          //   'Your file has been deleted.',
          //   'success'
          // )
          that.setFlagColores(1);
        } else if (
          /* Read more about handling dismissals below */
          result.dismiss === Swal.DismissReason.cancel
        ) {
          // swalWithBootstrapButtons.fire(
          //   'Cancelled',
          //   'Your imaginary file is safe :)',
          //   'error'
          // )
          that.setFlagColores(0);
        }
      });

    }else if((this.flag_colores === null || this.flag_colores == 0) && this.flag_stock === null){

      swalWithBootstrapButtons.fire({
        //title: 'Are you sure?',
        text: "Indique si desea incluir manejo de Stock en sus productos.",
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Si',
        cancelButtonText: 'No',
        reverseButtons: true
      }).then((result) => {
        if (result.isConfirmed) {
          // swalWithBootstrapButtons.fire(
          //   'Deleted!',
          //   'Your file has been deleted.',
          //   'success'
          // )
          that.setFlagStock(1);
        } else if (
          /* Read more about handling dismissals below */
          result.dismiss === Swal.DismissReason.cancel
        ) {
          // swalWithBootstrapButtons.fire(
          //   'Cancelled',
          //   'Your imaginary file is safe :)',
          //   'error'
          // )
          that.setFlagStock(0);
        }
      });

    }else{

      this.lista = false;
      this.crearFormulario(0);
      this.crearListenersForm();

      this.clearImage();
      this.ressetColor();

      if(this.flag_colores == 1){
        this.colores = [];
      }else{
        this.colores = [
          {
            id:Date.now().toString(),
            nombre:'Ninguno',
            status:1,
            tipos:[
              {
                id:Date.now().toString(),
                nombre:'Ninguno',
                precio:null,
                status:1,
                stock:1,
              }
            ],
           }
        ];
      }

      this.imagenes = [];
      this.selectImgIndex = null;
      this.imgPostBase64 = this.noImage;

    }
  }

  aEditar(item, index: number): void {
    this.lista = false;
    this.crearFormulario(1);

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    this.myForm.patchValue({nombre : this.selectObj.nombre});
    this.myForm.patchValue({url : this.selectObj.url});
    this.myForm.patchValue({descripcion : this.selectObj.descripcion});
    this.myForm.patchValue({precio : this.selectObj.precio});
    this.myForm.patchValue({stock : this.selectObj.stock});

    this.ressetColor();

    this.getColores(this.selectObj.id);
    this.getImagenes(this.selectObj.id);
    
  }

  guardar(): void {
    console.log( this.myForm );

    if ( this.myForm.invalid ) {

      // if(this.myForm.value.url == '' || this.myForm.value.url == null){
      //   Swal.fire({
      //     title: 'Warning',
      //     text: 'Suba una imagen',
      //     icon: 'warning'
      //   });
      // }

      return Object.values( this.myForm.controls ).forEach( control => {
        
        if ( control instanceof FormGroup ) {
          Object.values( control.controls ).forEach( control => control.markAsTouched() );
        } else {
          control.markAsTouched();
        }
 
      });
     
    }else{
      if (this.accion == 0) {
        this.crear();
      }else if (this.accion == 1) {
        this.editar();
      }
    }
  }

  crear(): void {

    if (this.colores.length == 0) {
      Swal.fire({
        title: 'Warning',
        text: 'El producto debe tener al menos un color.',
        icon: 'warning'
      });
    }/*else if(this.imagenes.length == 0){
      Swal.fire({
        title: 'Warning',
        text: 'Suba una imagen.',
        icon: 'warning'
      });
    }*/else{

      if(this.imagenes.length == 0){
        this.myForm.patchValue({url : 'https://apisocial.internow.com.mx/images_uploads/no_image.png'});
      }

      if(this.myForm.value.precio === null || this.myForm.value.precio < 0){
        this.myForm.patchValue({precio : 0});
        if(this.flag_colores === 0){
          this.colores[0].tipos[0].precio = 0;
        }
      }

      if(this.myForm.value.stock === null || this.myForm.value.stock < 0){
        this.myForm.patchValue({stock : 0});
        if(this.flag_colores === 0 && this.flag_stock === 1){
          this.colores[0].tipos[0].stock = 0;
        }
      }
    
      var datos = {
        token : this.token_internow,
        nombre : this.myForm.value.nombre,
        url : this.myForm.value.url,
        precio : this.myForm.value.precio,
        stock : this.myForm.value.stock,
        descripcion : this.myForm.value.descripcion,
        cliente_id: this.cliente_id,
        imagenes: JSON.stringify(this.imagenes),
        colores: JSON.stringify(this.colores),
      };

      Swal.fire({
        title: 'Espere',
        text: 'Ejecutando',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;

      this.api_serv.postQuery('productos', datos)
      .subscribe({
        next(data : any) {
          console.log(data);
          
          that.myForm.reset({});

          data.producto.status = true;
          
          that.listado.push(data.producto);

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

  editar(): void {

    if (this.colores.length == 0) {
      Swal.fire({
        title: 'Warning',
        text: 'El producto debe tener al menos un color.',
        icon: 'warning'
      });
    }/*else if(this.imagenes.length == 0){
      Swal.fire({
        title: 'Warning',
        text: 'Suba una imagen.',
        icon: 'warning'
      });
    }*/else{

      if(this.imagenes.length == 0){
        this.myForm.patchValue({url : 'https://apisocial.internow.com.mx/images_uploads/no_image.png'});
      }

      if(this.myForm.value.precio === null || this.myForm.value.precio < 0){
        this.myForm.patchValue({precio : 0});
      }

      if(this.myForm.value.stock === null || this.myForm.value.stock < 0){
        this.myForm.patchValue({stock : 0});
      }
    
      var datos = {
        token : this.token_internow,
        nombre : this.myForm.value.nombre,
        url : this.myForm.value.url,
        precio : this.myForm.value.precio,
        stock : this.myForm.value.stock,
        descripcion : this.myForm.value.descripcion,
        //cliente_id: this.cliente_id,
        //imagenes: JSON.stringify(this.imagenes),
        //colores: JSON.stringify(this.colores),
      };

      Swal.fire({
        title: 'Espere',
        text: 'Ejecutando',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;

      this.api_serv.putQuery(`productos/${ this.selectObj.id }`, datos)
      .subscribe({
        next(data : any) {
          console.log(data);
          
          for (var i = 0; i < that.listado.length; ++i) {
            if (that.listado[i].id == that.selectObj.id) {
              that.listado[i].nombre = that.myForm.value.nombre;
              that.listado[i].precio = that.myForm.value.precio;
              that.listado[i].stock = that.myForm.value.stock;
              that.listado[i].descripcion = that.myForm.value.descripcion;
              that.listado[i].url = that.myForm.value.url;
            }
          }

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

  eliminar( item, index: number ) {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea eliminar el producto ${ item.nombre }`,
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
    
        this.api_serv.deleteQuery(`productos/${ item.id }`)
        .subscribe({
          next(data : any) {
            console.log(data);
            
            that.listado.splice(index, 1);
    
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

  ressetColor(){
    this.color = {
      id:null,
      nombre:null,
      status:1,
      tipos:[],
    };

    this.ressetTipo();
  }

  ressetTipo(){
    this.tipo = {
      id:null,
      nombre:null,
      precio:null,
      status:1,
      stock:null,
     };
  }

  agregarTipo(){
   
    if (this.tipo.nombre == null || this.tipo.nombre == "") {
      Swal.fire({
        title: 'Warning',
        text: 'Introduzca un nombre al tipo.',
        icon: 'warning'
      });
    }else if ((this.tipo.precio === null || this.tipo.precio == "") && this.tipo.precio != 0) {
      Swal.fire({
        title: 'Warning',
        text: 'Introduzca un precio al tipo.',
        icon: 'warning'
      });
    }else if ((this.tipo.stock === null || this.tipo.stock == "") && this.tipo.stock != 0) {
      Swal.fire({
        title: 'Warning',
        text: 'Introduzca un stock al tipo.',
        icon: 'warning'
      });
    }else{

      if(this.tipo.stock < 0){
        this.tipo.stock = 0;
      }

      if(this.tipo.precio < 0){
        this.tipo.precio = 0;
      }

      let esta = false;
      
      if (!this.tipo.id) {
        for (var i = 0; i < this.color.tipos.length; i++) {
          if (this.color.tipos[i].nombre == this.tipo.nombre) {
            esta = true;
            Swal.fire({
              title: 'Warning',
              text: 'Ya existe otro tipo con ese nombre.',
              icon: 'warning'
            });
          }
        }
        if(!esta){

          if(this.accion == 0){
            this.tipo.id = Date.now().toString();
            this.color.tipos.push(this.tipo);
            this.ressetTipo();
          }else if(this.accion == 1){
            if(!this.color.id){
              this.tipo.id = Date.now().toString();
              this.color.tipos.push(this.tipo);
              this.ressetTipo()
            }else{
              this.setTipo(this.color.id);
            }
          }

        }
      }else{
        for (var i = 0; i < this.color.tipos.length; i++) {
          if (this.color.tipos[i].id != this.tipo.id &&
            this.color.tipos[i].nombre == this.tipo.nombre) {
            esta = true;
            Swal.fire({
              title: 'Warning',
              text: 'Ya existe otro tipo con ese nombre.',
              icon: 'warning'
            });
          }
        }
        if(!esta){

          if(this.accion == 0){
            for (var i = 0; i < this.color.tipos.length; i++) {
              if (this.color.tipos[i].id == this.tipo.id) {
                this.color.tipos[i].nombre = this.tipo.nombre;
                this.color.tipos[i].precio = this.tipo.precio;
                this.color.tipos[i].stock = this.tipo.stock;
                this.ressetTipo();
              }
            }
          }else if(this.accion == 1){
            if(!this.color.id){
              for (var i = 0; i < this.color.tipos.length; i++) {
                if (this.color.tipos[i].id == this.tipo.id) {
                  this.color.tipos[i].nombre = this.tipo.nombre;
                  this.color.tipos[i].precio = this.tipo.precio;
                  this.color.tipos[i].stock = this.tipo.stock;
                  this.ressetTipo();
                }
              }
            }else{
              this.updateTipo(this.tipo.id);
            } 
          }
        } 
      }
    }
  }

  setTipo(color_id): void {

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      nombre: this.tipo.nombre,
      precio: this.tipo.precio,
      stock: this.tipo.stock,

    };

    var that = this;

    this.api_serv.postQuery(`productos/set_tipo/${ color_id }`,datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });
        that.ressetTipo();
        that.getMisTipos(that.color.id);
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  updateTipo(tipo_id): void {

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      nombre: this.tipo.nombre,
      precio: this.tipo.precio,
      stock: this.tipo.stock,

    };

    var that = this;

    this.api_serv.putQuery(`productos/update_tipo/${ tipo_id }`,datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });
        that.ressetTipo();
        that.getMisTipos(that.color.id);
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  getMisTipos(color_id): void {

    var datos= {};
    var that = this;

    this.api_serv.getQuery(`productos/get_tipos/${ color_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.color.tipos = data.tipos;
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  editTipo(index, item){
    this.tipo=JSON.parse(JSON.stringify(item));
  }

  clearTipo(index, item){
    this.color.tipos.splice(index, 1);
    this.ressetTipo();
  }

  agregarColor(){
    if (this.color.nombre == null || this.color.nombre == "") {
      Swal.fire({
        title: 'Warning',
        text: 'Introduzca un nombre al color.',
        icon: 'warning'
      });
    }else if (this.color.tipos.length == 0) {
      Swal.fire({
        title: 'Warning',
        text: 'El color debe tener al menos un tipo.',
        icon: 'warning'
      });
    }else{

      let esta = false;
      
      if (!this.color.id) {
        for (var i = 0; i < this.colores.length; i++) {
          if (this.colores[i].nombre == this.color.nombre) {
            esta = true;
            Swal.fire({
              title: 'Warning',
              text: 'Ya existe otro color con ese nombre.',
              icon: 'warning'
            });
          }
        }
        if(!esta){

          if(this.accion == 0){
            this.color.id = Date.now().toString();
            this.colores.push(this.color);
            this.ressetColor();
          }else if(this.accion == 1){
            this.setColor(this.selectObj.id);
          }
          
          //para cerrar la modal
          let click_event = new CustomEvent('click');
          let btn_element = document.querySelector('#btnAtras');
          btn_element.dispatchEvent(click_event);
        }
      }else{
        for (var i = 0; i < this.colores.length; i++) {
          if (this.colores[i].id != this.color.id &&
            this.colores[i].nombre == this.color.nombre) {
            esta = true;
            Swal.fire({
              title: 'Warning',
              text: 'Ya existe otro color con ese nombre.',
              icon: 'warning'
            });
          }
        }
        if(!esta){
          if(this.accion == 0){
            for (var i = 0; i < this.colores.length; i++) {
              if (this.colores[i].id == this.color.id) {
                this.colores[i].nombre = this.color.nombre;
                this.colores[i].tipos = this.color.tipos;
                this.ressetColor();
              }
            }
          }else if(this.accion == 1){
            this.updateColor(this.color.id);
          }
          
          //para cerrar la modal
          let click_event = new CustomEvent('click');
          let btn_element = document.querySelector('#btnAtras');
          btn_element.dispatchEvent(click_event);
        } 
      }

    }
  }

  setColor(producto_id): void {

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      nombre: this.color.nombre,
      tipos: JSON.stringify(this.color.tipos),

    };

    var that = this;

    this.api_serv.postQuery(`productos/set_color/${ producto_id }`,datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });
        that.ressetColor();
        that.getColores(producto_id);
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  updateColor(color_id): void {

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      nombre: this.color.nombre,

    };

    var that = this;

    this.api_serv.putQuery(`productos/update_color/${ color_id }`,datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });
        that.ressetColor();
        that.getColores(that.selectObj.id);
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  editColor(index, item){
    this.color=JSON.parse(JSON.stringify(item));
  }

  clearColor(index, item){
    this.colores.splice(index, 1);
    this.ressetColor();
  }

  nuevaImagen(){
    this.fileInputSlider.nativeElement.click();
  }

  imagenSiguiente(){
    if(this.selectImgIndex < this.imagenes.length-1){

      this.selectImgIndex++;
      this.imgPostBase64 = this.imagenes[this.selectImgIndex].url;

    }else{
      //this.showToast('info', 'Info!', 'Imagen final');
    }
  }

  imagenAnterior(){
    if(this.selectImgIndex > 0){

      this.selectImgIndex--;
      this.imgPostBase64 = this.imagenes[this.selectImgIndex].url;

    }else{
      //this.showToast('info', 'Info!', 'Imagen inicial');
    }
  }


  eliminarImagen( ) {

    if(this.selectImgIndex === null){
      return;
    }else{

      Swal.fire({
        title: '¿Está seguro?',
        text: `Está seguro que desea eliminar la imagen`,
        icon: 'question',
        showConfirmButton: true,
        showCancelButton: true
      }).then( resp => {

        if ( resp.value ) {

          if(this.accion == 0){

            this.imagenes.splice(this.selectImgIndex, 1);

            if(this.imagenes.length > 0){
              this.selectImgIndex = 0;
              this.myForm.patchValue({url : this.imagenes[this.selectImgIndex].url});
              this.imgPostBase64 = this.imagenes[this.selectImgIndex].url;
            }else{
              this.selectImgIndex = null;
              this.myForm.patchValue({url : null});
              this.imgPostBase64 = this.noImage;
            }

          }else if(this.accion == 1){

            Swal.fire({
              title: 'Espere',
              text: 'Ejecutando',
              icon: 'info',
              allowOutsideClick: false
            });
            Swal.showLoading();

            var datos= {};

            var that = this;

            this.api_serv.deleteQuery(`productos/destroy_imagen/${ this.imagenes[this.selectImgIndex].id }?token=${ this.token_internow }`,)
            .subscribe({
              next(data : any) {
                console.log(data);
                Swal.fire({
                  title: 'Info',
                  text: data.message,
                  icon: 'info',
                });

                that.imagenes.splice(that.selectImgIndex, 1);

                if(that.imagenes.length > 0){
                  that.selectImgIndex = 0;
                  that.myForm.patchValue({url : that.imagenes[that.selectImgIndex].url});
                  that.imgPostBase64 = that.imagenes[that.selectImgIndex].url;
                }else{
                  that.selectImgIndex = null;
                  that.myForm.patchValue({url : null});
                  that.imgPostBase64 = that.noImage;
                }

              },
              error(msg) {
                console.log(msg);
                that.tratarError(msg);
              }
            });

          }

          
          
        }

      });

    }

  }

  capturarFile(event): any {
    const archivoCapturado = event.target.files[0]
    this.extraerBase64(archivoCapturado).then((imagen: any) => {
      this.previsualizacion = imagen.base;
      console.log(imagen);

    })
    this.archivos.push(archivoCapturado)
    // 
    // console.log(event.target.files);

    setTimeout(()=>{
      this.subirArchivo();
    },200);

  }

  extraerBase64 = async ($event: any) => new Promise((resolve, reject) => {
    try {
      const unsafeImg = window.URL.createObjectURL($event);
      const image = this.sanitizer.bypassSecurityTrustUrl(unsafeImg);
      const reader = new FileReader();
      reader.readAsDataURL($event);
      reader.onload = () => {
        resolve({
          base: reader.result
        });
      };
      reader.onerror = error => {
        resolve({
          base: null
        });
      };

    } catch (e) {
      return null;
    }
  })


  /**
   * Limpiar imagen
   */
  clearImage(): any {
    this.previsualizacion = '';
    this.archivos = [];
    //this.imagen = null;
  }

  /**
   * Subir archivo
   */
  subirArchivo(): any {
    try {
      this.loading = true;
      const formularioDeDatos = new FormData();
      /* this.archivos.forEach(archivo => {
        formularioDeDatos.append('files', archivo)
      }) */

      if (this.archivos.length > 0) {
        formularioDeDatos.append('archivo', this.archivos[0]); 

        Swal.fire({
          title: 'Espere',
          text: 'Subiendo imagen...',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();       

        this.loading = true;

        var that = this;
      
        this.api_serv.postQueryUpload('productos/upload/archivo', formularioDeDatos)
        .subscribe({
          next(data : any) {
            console.log(data);
            //console.log('Respuesta del servidor', data);
            that.imagenes.push(data.imagen);
            that.loading = false;

            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });

            if(that.imagenes.length == 1){
              that.selectImgIndex = 0;
            }else{
              that.selectImgIndex++;
            }
            
            that.imgPostBase64 = that.imagenes[that.selectImgIndex].url;

            that.clearImage();

            if(that.imagenes.length > 0){
              that.myForm.patchValue({url : that.imagenes[0].url});
            }else{
              that.myForm.patchValue({url : null});
            }

            if(that.accion == 1){
              that.setImagen(that.selectObj.id, data.imagen.url)
            }
            
          },
          error(msg) {
            console.log(msg);
            that.loading = false;
            that.tratarError(msg);
    
          }
        });


      }else{

        Swal.fire({
          title: 'Warning',
          text: 'Seleccione una imagen.',
          icon: 'warning'
        });

      }


    } catch (e) {
      this.loading = false;
      console.log('ERROR', e);
      Swal.fire({
        title: 'Error',
        text: 'Error al subir la imagen.',
        icon: 'error'
      });
    }
  }

  setImagen(producto_id, url): void {

    // Swal.fire({
    //   title: 'Espere',
    //   text: 'Ejecutando',
    //   icon: 'info',
    //   allowOutsideClick: false
    // });
    // Swal.showLoading();

    var datos= {
      token: this.token_internow,
      url: url,

    };

    var that = this;

    this.api_serv.postQuery(`productos/set_imagen/${ producto_id }`,datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        // Swal.fire({
        //   title: 'Info',
        //   text: data.message,
        //   icon: 'info',
        // });
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  getColores(producto_id){

    this.colores = [];

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos = {};
    var that = this;

    this.api_serv.getQuery(`productos/get_colores/${ producto_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        for (var i = 0; i < data.colores; ++i) {
          data.colores[i].status = (data.colores[i].status==1)?true:false;
        }

        that.colores = data.colores;
        Swal.close();
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  getImagenes(producto_id){

    this.imagenes = [];
    this.selectImgIndex = null;
    this.imgPostBase64 = this.noImage;

    var datos = {};
    var that = this;

    this.api_serv.getQuery(`productos/get_imagenes/${ producto_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.imagenes = data.imagenes;

        if(that.imagenes.length > 0){
          that.selectImgIndex = 0;
          that.imgPostBase64 = that.imagenes[that.selectImgIndex].url;
        }

      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  toggleStatus(item: any) {
    //item.status = !item.status;
    console.log(`Status of ${item.nombre} changed to ${item.status}`);
    // Agrega aquí la lógica que deseas ejecutar al cambiar el estado del switch

    var datos = {
      token : this.token_internow,
      status : (item.status)?1:0,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`productos/${ item.id }`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });

      },
      error(msg) {
        console.log(msg);
        item.status = !item.status;
        that.tratarError(msg);
      }
    });

  }

  toggleStatusColor(item: any) {
    //item.status = !item.status;
    console.log(`Status of ${item.nombre} changed to ${item.status}`);
    // Agrega aquí la lógica que deseas ejecutar al cambiar el estado del switch

    var datos = {
      token : this.token_internow,
      status : (item.status)?1:0,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`productos/update_color/${ item.id }`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        
        Swal.fire({
          title: 'Info',
          text: data.message,
          icon: 'info',
        });

      },
      error(msg) {
        console.log(msg);
        item.status = !item.status;
        that.tratarError(msg);
      }
    });

  }

  opcionSelColores() {
    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      flag_colores: this.flag_colores,

    };

    var that = this;

    this.api_serv.putQuery(`bots_cliente/${ this.cliente.id }`,datos)
    .subscribe({
      next(data : any) {
        //console.log(data);
        if(that.flag_colores == '1'){
          Swal.fire({
            title: 'Info',
            text: 'Tallas y Colores activados.',
            icon: 'info',
          });
        }else{
          Swal.fire({
            title: 'Info',
            text: 'Tallas y Colores desactivados.',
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

  setFlagColores(flag) {
    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      flag_colores: flag,

    };

    var that = this;

    this.api_serv.putQuery(`bots_cliente/${ this.cliente.id }`,datos)
    .subscribe({
      next(data : any) {
        //console.log(data);
        that.flag_colores = flag;
        if(that.flag_colores == 1){
          /*Swal.fire({
            title: 'Info',
            text: 'Tallas y Colores activados.',
            icon: 'info',
          });
          that.aCrear();*/

          that.setCostoEnvio();
        }else{
          
          if(that.flag_stock === null){

            const swalWithBootstrapButtons = Swal.mixin({
              customClass: {
                confirmButton: 'btn btn-success',
                cancelButton: 'btn btn-danger'
              },
              buttonsStyling: false
            });

            swalWithBootstrapButtons.fire({
              //title: 'Are you sure?',
              text: "Indique si desea incluir manejo de Stock en sus productos.",
              icon: 'question',
              showCancelButton: true,
              confirmButtonText: 'Si',
              cancelButtonText: 'No',
              reverseButtons: true
            }).then((result) => {
              if (result.isConfirmed) {
                // swalWithBootstrapButtons.fire(
                //   'Deleted!',
                //   'Your file has been deleted.',
                //   'success'
                // )
                that.setFlagStock(1);
              } else if (
                /* Read more about handling dismissals below */
                result.dismiss === Swal.DismissReason.cancel
              ) {
                // swalWithBootstrapButtons.fire(
                //   'Cancelled',
                //   'Your imaginary file is safe :)',
                //   'error'
                // )
                that.setFlagStock(0);
              }
            });

          }else{
            /*Swal.fire({
              title: 'Info',
              text: 'Tallas y Colores desactivados.',
              icon: 'info',
            });
            that.aCrear();*/
            that.setCostoEnvio();
          }
        }
        
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  setFlagStock(flag) {
    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      token: this.token_internow,
      flag_stock: flag,

    };

    var that = this;

    this.api_serv.putQuery(`bots_cliente/${ this.cliente.id }`,datos)
    .subscribe({
      next(data : any) {
        //console.log(data);
        that.flag_stock = flag;
        /*if(that.flag_stock == 1){
          Swal.fire({
            title: 'Info',
            text: 'Stock activado.',
            icon: 'info',
          });
        }else{
          Swal.fire({
            title: 'Info',
            text: 'Stock desactivado.',
            icon: 'info',
          });
        }
        that.aCrear();*/
        that.setCostoEnvio();
        
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  async setCostoEnvio() {
    try {
      const { value: numberValue } = await Swal.fire({
        title: 'Costo de Envío',
        input: 'number',
        inputLabel: 'Envío',
        inputPlaceholder: 'Ingresa el Costo de Envío',
        allowOutsideClick: false,
        allowEscapeKey: false // Evita que se cierre con la tecla "Esc"
      });

      if (numberValue !== undefined) {
        //Swal.fire(`Entered number: ${numberValue}`);

        if(numberValue === null || numberValue === ''){
          this.setCostoEnvio();
        }else{

          var costo_envio = numberValue;

          if(costo_envio < 0){
            costo_envio = 0;
          }

          Swal.fire({
            title: 'Espere',
            text: 'Ejecutando',
            icon: 'info',
            allowOutsideClick: false
          });
          Swal.showLoading();

          var datos= {
            token: this.token_internow,
            costo_envio: costo_envio,

          };

          var that = this;

          this.api_serv.putQuery(`bots_cliente/${ this.cliente.id }`,datos)
          .subscribe({
            next(data : any) {
              //console.log(data);
              that.aCrear();
              Swal.close ();
              
            },
            error(msg) {
              console.log(msg);
              that.tratarError(msg);
            }
          });

        }
        
      }
    } catch (error) {
      console.error('Error:', error);
    }
  }

}
