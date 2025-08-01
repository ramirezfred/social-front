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

declare var Conekta: any;

declare let paypal: any;

@Component({
  selector: 'app-marcas',
  templateUrl: './marcas.component.html',
  styleUrls: ['./marcas.component.scss']
})
export class MarcasComponent implements OnInit,  AfterViewInit {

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

  paymentForm: FormGroup;

  formErrors = {
      "number":"",
      "name":"",
      "exp_year":"",
      "exp_month":"",
      "cvc":""
  };
  public cargo = {
    "name" : "",
    "email" : "hola@goopy.app",
    "phone": "",   
    "reference": 0,
    "random_key": 0,
    "token_id": "",
    "name_order": "Pago marca social",
    "unit_price": 0,
    "quantity": "1",
    "amount": 0,
    "carrier": "Intenow Social",
    "street1": "Av. Central 111 2",
    "postal_code": "43612",
    "more_info": "Pago marca social",
    "brand_id": "",
    "last4": null,
    "brand": "",
    "cvv": "",
    "titular": "",
    "total": 0,
  };

  costo_marca = null;

  @ViewChild('paypal') paypalElement: ElementRef;
  planId: any;  
  subcripId: any; 

  pago = false;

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

      //produccion
      Conekta.setPublicKey('key_RpNuGt1gnj7kboEGh6AtXHs');
      //pruebas
      //Conekta.setPublicKey('key_LPgvccXbEvtt7tGH2Zzw94Q');

      this.color_a = this.sesion_serv.getColorA();
      this.color_b = this.sesion_serv.getColorB();
      this.crearFormulario(0);

      this.crearFormPago();
      this.crearListenersFormPago();

     }

  ngOnInit() {
    this.user_email = this.sesion_serv.getUserEmail();
    this.user_id = this.sesion_serv.getUserId();
    this.user_telefono = this.sesion_serv.getUserTelefono();

    this.searchSubscription = this.search_serv.buscar$.subscribe( termino => {
      this.inputTermino = termino;
      this.FilterByTermino();
      //console.log(termino);
    });
    
    this.getLista();
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
    this.renderButtonPayPal();
  }

  open(content) {
    this.modalService.open(content);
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

        
        for (var i = 0; i < that.listado.length; ++i) {
          if(that.listado[i].pay_next_day){
            let pay_next = that.listado[i].pay_next_day+'/'+that.listado[i].pay_next_month+'/'+that.listado[i].pay_next_year;
            that.listado[i].pay_next = pay_next;
          }else{
            that.listado[i].pay_next = null;
          }
        }

        that.listadoCopy = that.listado;
        that.rebootPag1();
        Swal.close ();

        if(that.listado.length == 0){
          that.primerRegistro();
        }/*else if(that.listado[0].redes.length == 0){
          //llevarlo a agregar la primera red
          that.router.navigateByUrl('/admin/redes');
        }*/
         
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
      text: `Registra tu primera Marca para comenzar a disfrutar de nuestros servicios.`,
      icon: 'info',
      showConfirmButton: true,
      //showCancelButton: true
    }).then( resp => {

      if ( resp.value ) {
        this.aCrear();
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
        logo  : ['', [ Validators.required, Validators.maxLength(250) ]  ],
      });    
    
    }else{
      this.accion = accion;
      this.myForm = this.fb.group({
        nombre  : ['', [ Validators.required, Validators.minLength(3) ]  ],    
        logo  : ['', [ Validators.required, Validators.maxLength(250) ]  ],
      }); 
    }
    
  }

  get nombreNoValido() {
    return this.myForm.get('nombre').invalid && this.myForm.get('nombre').touched
  }

  atras(): void {
    //this.setGradiente(this.color_a, this.color_b);
    this.lista = true;
    this.accion = null;
    this.selectObj = null;
    this.selectObjIndex = null;
    this.pago = false;
  }

  aCrear(): void {
    this.lista = false;
    this.crearFormulario(0);
    this.clearImage();

    this.servicios = []; 
  }

  aEditar(item, index: number): void {
    this.lista = false;
    this.crearFormulario(1);

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    this.myForm.patchValue({nombre : this.selectObj.nombre});
    this.myForm.patchValue({logo : this.selectObj.logo});

    this.servicios = this.selectObj.servicios;

    this.previsualizacion = this.selectObj.logo;
    
  }

  guardar(): void {
    console.log( this.myForm );

    if ( this.myForm.invalid ) {

      if(this.myForm.value.logo == '' || this.myForm.value.logo == null){
        Swal.fire({
          title: 'Warning',
          text: 'Suba una imagen',
          icon: 'warning'
        });
      }

      return Object.values( this.myForm.controls ).forEach( control => {
        
        if ( control instanceof FormGroup ) {
          Object.values( control.controls ).forEach( control => control.markAsTouched() );
        } else {
          control.markAsTouched();
        }
 
      });
     
    }else{
      if (this.servicios.length == 0) {
        Swal.fire({
          title: 'Error',
          text: 'Debe tener configurado al menos un servicio',
          icon: 'error'
        });
      }else{
        if (this.accion == 0) {
          this.crear();
        }else if (this.accion == 1) {
          this.editar();
        }
      }
      
    }
  }

  crear(): void {
    
    var datos = {
      nombre : this.myForm.value.nombre,
      logo : this.myForm.value.logo,
      user_id: this.user_id,
      servicios: JSON.stringify(this.servicios) 
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.postQuery('marcas', datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        
        that.myForm.reset({});
        that.servicios = [];

        if(data.marca.pay_next_day){
          let pay_next = data.marca.pay_next_day+'/'+data.marca.pay_next_month+'/'+data.marca.pay_next_year;
          data.marca.pay_next = pay_next;
        }else{
          data.marca.pay_next = null;
        }

        that.listado.push(data.marca);

        if(that.listado.length == 1){
          Swal.close ();
          //that.router.navigateByUrl('/admin/redes');
          that.initPagoConekta();
          that.aPagar(that.listado[0], 0);
          that.getCostoMarca();
        }else{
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

  editar(): void {

    var datos = {
      nombre : this.myForm.value.nombre,
      logo : this.myForm.value.logo,
      servicios: JSON.stringify(this.servicios)
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`marcas/${ this.selectObj.id }`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);

        if(data.marca.pay_next_day){
          let pay_next = data.marca.pay_next_day+'/'+data.marca.pay_next_month+'/'+data.marca.pay_next_year;
          data.marca.pay_next = pay_next;
        }else{
          data.marca.pay_next = null;
        }
        
        that.listado[that.selectObjIndex] = data.marca;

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
  
  aCrearService(content) {
    
    this.service_description = '';
    
    this.modalService.open(content);
  }

  newService(forma : NgForm){
    //console.log(forma);

    if(forma.invalid){

      Object.values( forma.controls ).forEach( control => {
        control.markAsTouched();
      });

      return;

    }else{

      let esta = false;

      for (var i = 0; i < this.servicios.length; ++i) {
        if(this.servicios[i] == this.service_description){
          esta = true;
        }
      }

      if(!esta){
        this.servicios.push(this.service_description);
        this.modalService.dismissAll();
      }else{
        Swal.fire({
          title: 'Warning',
          text: 'Ya tienes un servicio con esa descripción.',
          icon: 'warning'
        });
      }

    }
  }

  removeServiceForm(index){
    if(this.servicios.length == 1){

      Swal.fire({
        title: 'Warning',
        text: 'Debe tener configurado al menos un servicio',
        icon: 'warning'
      });

    }

    this.servicios.splice(index, 1);
  }

  removeServiceTabla(marca,index){
    if(marca.servicios.length == 1){

      Swal.fire({
        title: 'Warning',
        text: 'Debe tener configurado al menos un servicio',
        icon: 'warning'
      });

    }else{

      let services_aux = marca.servicios;

      services_aux.splice(index, 1);

      var datos = {
        servicios : JSON.stringify(services_aux),
      };

      Swal.fire({
        title: 'Espere',
        text: 'Ejecutando',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;

      this.api_serv.putQuery(`marcas/servicios/${ marca.id }`, datos)
      .subscribe({
        next(data : any) {
          console.log(data);
          
          marca.servicios = data.servicios;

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
    this.myForm.patchValue({logo : ''});
    this.imagen = null;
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
        formularioDeDatos.append('imagen', this.archivos[0]);        
        formularioDeDatos.append('carpeta', 'marcas');      
        formularioDeDatos.append('url_imagen', this.api_serv.getRutaImages());

        Swal.fire({
          title: 'Espere',
          text: 'Subiendo imagen',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();

      }else{
        //alert('Seleccione una imagen');

        Swal.fire({
          title: 'Warning',
          text: 'Seleccione una imagen',
          icon: 'warning'
        });

      }

      var that = this;
      
      this.api_serv.postQueryUpload('imagenes', formularioDeDatos)
      .subscribe({
        next(data : any) {
          //console.log(data);
          console.log('Respuesta del servidor', data);
          that.myForm.patchValue({logo : data.imagen});
          that.imagen = data.imagen;
          //that.uploadForm.get('imagen').setValue(data.imagen);
          that.loading = false;

          Swal.fire({
            title: 'Info',
            text: data.message,
            icon: 'info',
          });
          
        },
        error(msg) {
          console.log(msg);
          that.loading = false;

          that.tratarError(msg);
  
        }
      });

    } catch (e) {
      this.loading = false;
      console.log('ERROR', e);
    }
  }

  eliminar( item, index: number ) {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea eliminar la marca ${ item.nombre }`,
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
    
        this.api_serv.deleteQuery(`marcas/${ item.id }`)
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

  aPagar(item, index: number): void {

    //this.selectObj = Object.assign({},obj);
    this.selectObj = JSON.parse(JSON.stringify(item));
    this.selectObjIndex = index;

    // //this.cargo.unit_price = (parseFloat(10)-1)*100; //Lo calculo en la API
    this.cargo.unit_price = (10 - 1)*100; //Lo calculo en la API
    this.cargo.amount = 100;
    this.cargo.brand_id = this.selectObj.id;
    this.cargo.total = 10; //Lo calculo en la API
    this.cargo.more_info = "Pago de marca id "+this.selectObj.id;

    //this.modalService.open(content);
    this.pago = true;
  }

  initPagoConekta(){
    this.crearFormPago();
    this.crearListenersFormPago();
  }

  crearFormPago() {
    this.paymentForm = this.fb.group({
      number: ['', [Validators.required]],
      name: ['', [Validators.required]],
      exp_year: ['', [Validators.required]],
      exp_month: ['', [Validators.required]],
      cvc: ['', [Validators.required]],
      check: [false]
    });
  }

  crearListenersFormPago(){
    this.paymentForm.valueChanges.subscribe(data => this.onValueChanged(data));
    this.onValueChanged();

    this.cargo.name = null;
    this.cargo.email = this.user_email;
    this.cargo.phone = this.user_telefono;
    this.cargo.reference = new Date().getTime();
    this.cargo.random_key = new Date().getTime();

    // //this.cargo.unit_price = (parseFloat(10)-1)*100; //Lo calculo en la API
    // this.cargo.unit_price = (10 - 1)*100; //Lo calculo en la API
    // this.cargo.amount = 100;
    // this.cargo.brand_id = this.selectObj.id;
    // this.cargo.total = 10; //Lo calculo en la API
    // this.cargo.more_info = "Pago de marca id "+this.selectObj.id;

    this.paymentForm.controls['number'].valueChanges.subscribe(
        (selectedValue) => {
          var target = selectedValue;
          if (selectedValue.toString().length > 16) {
            this.paymentForm.patchValue({number: selectedValue.substr(0, 16)});
            target = selectedValue.substr(0, 16);
          }
          var tgt = Conekta.card.validateNumber(target);
          if (!tgt) {
            this.paymentForm.controls['number'].setErrors({'incorrect': true});
          }
          var yr = Conekta.card.getBrand(selectedValue);
          if (yr) {
            this.cargo.brand = yr;
          }
        }
      );
      this.paymentForm.controls['cvc'].valueChanges.subscribe(
        (selectedValue) => {
          var cvv = selectedValue;
          if (selectedValue.toString().length > 4) {
            this.paymentForm.patchValue({cvc: selectedValue.substr(0, 4)});
            cvv = selectedValue.substr(0, 4);
          }
          var cv = Conekta.card.validateCVC(cvv);
          if (!cv) {
            this.paymentForm.controls['cvc'].setErrors({'incorrect': true});
          }
        }
      );
      this.paymentForm.controls['exp_month'].valueChanges.subscribe(
        (selectedValue) => {
          var month = selectedValue;
          if (selectedValue.toString().length > 2) {
            this.paymentForm.patchValue({exp_month: selectedValue.substr(0, 2)});
            month = selectedValue.substr(0, 2);
          }
          var mt = Conekta.card.validateExpirationDate(month, this.paymentForm.value.exp_year);
          if (this.paymentForm.value.exp_year != '') {
            if (!mt) {
              this.paymentForm.controls['exp_month'].setErrors({'incorrect': true});
              this.paymentForm.controls['exp_year'].setErrors({'incorrect': true});
            } else {
              this.paymentForm.controls['exp_year'].setErrors(null);
            }
          }          
        }
      );
      this.paymentForm.controls['exp_year'].valueChanges.subscribe(
        (selectedValue) => {
          var year = selectedValue;
          if (selectedValue.toString().length > 4) {
            this.paymentForm.patchValue({exp_year: selectedValue.substr(0, 4)});
            year = selectedValue.substr(0, 4);
          }
          var yr = Conekta.card.validateExpirationDate(this.paymentForm.value.exp_month,year);
          if (!yr) {
            this.paymentForm.controls['exp_month'].setErrors({'incorrect': true});
            this.paymentForm.controls['exp_year'].setErrors({'incorrect': true});
          } else {
            this.paymentForm.controls['exp_month'].setErrors(null);
          }
        }
      );
  }

  onValueChanged(data?: any) {
    if (!this.paymentForm) { return; }
    const form = this.paymentForm;

    for (const field in this.formErrors) { 
      const control = form.get(field);
      this.formErrors[field] = '';
      if (control && control.dirty && !control.valid) {
        for (const key in control.errors) {
          this.formErrors[field] += true;
          console.log(key);
        }
      } 
    }
  }

  validateAllFormFields(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(field => {
      const control = formGroup.get(field);
      if (control instanceof FormControl) {
        control.markAsDirty({ onlySelf:true });
        this.onValueChanged();
      } else if (control instanceof FormGroup) {
        this.validateAllFormFields(control);
      }
    });
  }

  pagar(form){
    if (this.paymentForm.valid) {
      //this.loading = true;
      Swal.fire({
        title: 'Espere',
        text: 'Validando información...',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;
      let pay = { "card": form.value};
      Conekta.Token.create(pay, function SuccessCallback(response) {
        console.log(response);

        Swal.close();

        that.cargo.token_id = response.id;           
        that.paymentCharge();

        //para cerrar la modal
        that.modalService.dismissAll();
      }
      , function ErrorCallback(response) {
        console.log(response);
        //that.loading = false;
        Swal.fire({
          title: 'Error',
          text: response.message_to_purchaser,
          icon: 'error'
        });
      });
      
    } else {
      this.validateAllFormFields(this.paymentForm);
      Swal.fire({
        title: 'Error',
        text: 'Faltan datos de la tarjeta',
        icon: 'error'
      });
    };
  };

  paymentCharge(): void {

    //this.loading = true;
    Swal.fire({
      title: 'Espere',
      text: 'Generando el pago...',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();


    var that = this;

    this.api_serv.postQuery(`conekta/order`, this.cargo)
    .subscribe({
      next(data : any) {
        console.log(data);

        if (data.conekta.object === 'order') {
          if (data.conekta.payment_status === "paid") {

            if(that.listado.length == 1 && that.listado[0].redes.length == 0){
              Swal.close ();
              that.router.navigateByUrl('/admin/redes');
            }else{
              Swal.fire({
                title: 'Info',
                text: 'Pago procesado exitosamente...',
                icon: 'info',
              });

              that.selectObj.status = 1;
              that.listado[that.selectObjIndex].status = 1;
              let pay_next = data.marca.pay_next_day+'/'+data.marca.pay_next_month+'/'+data.marca.pay_next_year;
              that.listado[that.selectObjIndex].pay_next = pay_next;
              that.atras(); 
            }
          }          
        }
        if (data.conekta.object === 'error') {
          Swal.fire({
            title: 'Error',
            text: data.conekta.details[0].message,
            icon: 'error'
          });
        } 

        that.atras();

      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
        Swal.fire({
          title: 'Error',
          text: msg.error.conekta.details[0].message,
          icon: 'error'
        });
      }
    });
  }

  getCostoMarca() {
    this.costo_marca = null;
    var that = this;
    this.api_serv.getQuery(`sistema/costo_marca`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.costo_marca = data.costo_marca;
      },
      error(msg) {
        //console.log(msg);
        that.tratarError(msg);
      }
    });
  }

  renderButtonPayPal(){
    const self = this;  
    this.planId = 'P-7SS39068JW934232EMQMRY4I';  //Default Plan Id
    paypal.Buttons({  
      style: {
        //shape:   'rect',
        shape:   'pill',
        height :   40,
      },
      createSubscription: function (data, actions) {  
        return actions.subscription.create({  
          'plan_id': self.planId,  
        });  
      },  
      onApprove: function (data, actions) {  
        console.log(data);  
        //alert('You have successfully created subscription ' + data.subscriptionID);  
        //self.getSubcriptionDetails(data.subscriptionID); 
        self.pagoPayPal(data.subscriptionID); 
      },  
      onCancel: function (data) {  
        // Show a cancel page, or return to cart  
        console.log(data);  
      },  
      onError: function (err) {  
        // Show an error page here, when an error occurs  
        console.log(err);  
      }  
  
    }).render(this.paypalElement.nativeElement);
  }

  pagoPayPal(subscriptionID): void {

    var datos = {
      brand_id : this.selectObj.id,
      subscriptionID : subscriptionID,
    };

    //this.loading = true;
    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando...',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();


    var that = this;

    this.api_serv.postQuery(`paypal/order`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);

        if(that.listado.length == 1 && that.listado[0].redes.length == 0){
          Swal.close ();
          that.router.navigateByUrl('/admin/redes');
        }else{ 
          Swal.fire({
            title: 'Info',
            text: 'Pago procesado exitosamente...',
            icon: 'info',
          });

          that.selectObj.status = 1;
          that.listado[that.selectObjIndex].status = 1;
          let pay_next = data.marca.pay_next_day+'/'+data.marca.pay_next_month+'/'+data.marca.pay_next_year;
          that.listado[that.selectObjIndex].pay_next = pay_next;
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
