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
import { Observable } from "rxjs";
import { Subject } from 'rxjs';

import {NgbModal, ModalDismissReasons} from '@ng-bootstrap/ng-bootstrap';

import { LogoService } from '../../services/logo/logo.service';

@Component({
  selector: 'app-cfdi-config-empresa-bot',
  templateUrl: './cfdi-config-empresa-bot.component.html',
  styleUrls: ['./cfdi-config-empresa-bot.component.scss']
})
export class CfdiConfigEmpresaBotComponent implements OnInit, OnDestroy {

	private data:any;
	public loading = false;
	submitted = false;

  recordarme = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  myForm: FormGroup;
  accion : any = null; //0=crear 1=editar

  public previsualizacion: string;
  public archivos: any = [];

  token_internow = "";

  cliente_id : any = null;

  cliente = null;
  empresa : any = '';

  flag_descuento = null;
  flag_objetoImp = null;
  flag_retencion = null;
  flag_producto = null;

  catalogoRegimenFiscal = [];

  @ViewChild('fileInputKey') fileInputKey: ElementRef;
  @ViewChild('fileInputCer') fileInputCer: ElementRef;

  myFormProducto: FormGroup;
  @ViewChild('modalProducto') modalProducto : ElementRef;

  catalogoClaveProdServ = [];
  catalogoClaveUnidad = [];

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

    this.crearFormulario(1);
    this.crearListenersForm();

    this.crearFormProducto();
    this.crearListenersFormProducto();

    this.activatedRoute.params.subscribe( params => {
      console.log( params['cliente_id'] );

      this.cliente_id = params['cliente_id'];
      this.token_internow = params['token'];

    });

  }

  ngOnInit() {
    
    if(this.cliente_id && this.token_internow){
      this.getCliente();
      this.getCatalogoRegimen();
    }

  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
    const fieldsToDisableAutocomplete = ['input-pass', 'input-pass2'];
    this.disableAutocomplete(fieldsToDisableAutocomplete);
  }

  disableAutocomplete(inputIds) {
    inputIds.forEach((id) => {
      const input = document.getElementById(id);
      if (input) {
        input.setAttribute('autocomplete', 'off');
      }
    });
  }

  open(content) {
    this.modalService.open(content);
  }

  openLg(content) {
    //this.modalService.open(content, { size: 'lg' });
    this.modalService.open(content, { size: 'lg', backdrop: 'static', keyboard: false});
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

    this.api_serv.getQuery(`cfdi/get_cliente_empresa/${ this.cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente = data.cliente;
        that.empresa = data.cliente.empresa;

        that.myForm.patchValue({Rfc : data.cliente.cfdi_empresa.Rfc});
        that.myForm.patchValue({RazonSocial : data.cliente.cfdi_empresa.RazonSocial});
        that.myForm.patchValue({RegimenFiscal : data.cliente.cfdi_empresa.RegimenFiscal});
        that.myForm.patchValue({CP : data.cliente.cfdi_empresa.CP});
        that.myForm.patchValue({cer : data.cliente.cfdi_empresa.cer});
        that.myForm.patchValue({key : data.cliente.cfdi_empresa.key});

        that.flag_descuento = (data.cliente.cfdi_empresa.flag_descuento==1)?true:false;
        that.flag_objetoImp = (data.cliente.cfdi_empresa.flag_objetoImp==1)?true:false;
        that.flag_retencion = (data.cliente.cfdi_empresa.flag_retencion==1)?true:false;
        that.flag_producto = (data.cliente.cfdi_empresa.flag_producto==1)?true:false;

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

  aEditar(): void {
    this.accion = 1;
    this.crearFormulario(1);
    this.clearArchivo();
  }

  //accion 0=crear 1=editar
  crearFormulario(accion : number = 0) {

    if (accion == 1) {

      this.accion = accion;
      this.myForm = this.fb.group({
        Rfc  : ['', [ Validators.required, Validators.compose([Validators.minLength(12),Validators.maxLength(13)]), Validators.pattern('^[0-9A-Z]+$') ]  ],
        RazonSocial  : ['', [ Validators.required, Validators.maxLength(250) ]  ],
        RegimenFiscal  : ['', [ Validators.required ]  ],
        CP  : ['', [ Validators.required, Validators.compose([Validators.minLength(5),Validators.maxLength(5)]), Validators.pattern('^[0-9]+$') ]  ],
        cer  : ['', [ Validators.required, Validators.maxLength(255) ]  ],
        key  : ['', [ Validators.required, Validators.maxLength(255) ]  ],
        pass  : ['', [ Validators.maxLength(250) ]  ],
        pass2  : ['', [ Validators.maxLength(250) ]  ],
        zipcode_valid  : [false],
        
      });    
    
    }

    this.myForm.controls['cer'].disable();
    this.myForm.controls['key'].disable();
    
  }

  crearListenersForm(){

    this.myForm.get('CP').valueChanges.subscribe( valor => {

      if(valor.length == 5){

        this.validarZipcode(valor
          ).subscribe(res => {
            let cp = res;

            if(cp != ''){
              this.myForm.patchValue({zipcode_valid : true});
            }else{
              this.myForm.patchValue({zipcode_valid : false});
            }
        });
        
      }else{
        this.myForm.patchValue({zipcode_valid : false});
      }

    });
  }

  rfcKeyup(){
    let mayus = this.myForm.value.Rfc;
    mayus = mayus.toString().toUpperCase();
    this.myForm.patchValue({Rfc : mayus});
  }

  razonSocialKeyup(){
    let mayus = this.myForm.value.RazonSocial;
    mayus = mayus.toString().toUpperCase();
    this.myForm.patchValue({RazonSocial : mayus});
  }

  cargarDataMyForm(){
    this.myForm.patchValue({Rfc : ''});
    this.myForm.patchValue({RazonSocial : ''});
    this.myForm.patchValue({RegimenFiscal : ''});
    this.myForm.patchValue({CP : ''});
    this.myForm.patchValue({cer : ''});
    this.myForm.patchValue({key : ''});
    this.myForm.patchValue({pass : ''});
    this.myForm.patchValue({pass2 : ''});
    this.myForm.patchValue({zipcode_valid : false});

    Object.values( this.myForm.controls ).forEach( control => {
        
      if ( control instanceof FormGroup ) {
        Object.values( control.controls ).forEach( control => control.markAsUntouched() );
      } else {
        control.markAsUntouched();
      }

    });

  }

  get RfcNoValido() {
    return this.myForm.get('Rfc').invalid && this.myForm.get('Rfc').touched;
  }

  get RazonSocialNoValido() {
    return this.myForm.get('RazonSocial').invalid && this.myForm.get('RazonSocial').touched;
  }

  get RegimenFiscalNoValido() {
    return this.myForm.get('RegimenFiscal').invalid && this.myForm.get('RegimenFiscal').touched;
  }

  get CPNoValido() {
    return this.myForm.get('CP').invalid && this.myForm.get('CP').touched;
  }

  get cerNoValido() {
    return this.myForm.get('cer').invalid && this.myForm.get('cer').touched;
  }

  get keyNoValido() {
    return this.myForm.get('key').invalid && this.myForm.get('key').touched;
  }

  get passNoValido() {
    return this.myForm.get('pass').invalid && this.myForm.get('pass').touched;
  }

  get pass2NoValido() {
    const pass = this.myForm.get('pass').value;
    const pass2 = this.myForm.get('pass2').value;

    return ( pass === pass2 ) ? false : true;
  }

  guardar(): void {
    console.log( this.myForm );

    let pass_valid = (this.myForm.value.pass==this.myForm.value.pass2)?true:false;

    if ( this.myForm.invalid || !this.myForm.value.zipcode_valid || !pass_valid) {

      if(this.myForm.get('Rfc').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Ingresa tu Rfc',
          icon: 'warning'
        });
      }else if(this.myForm.get('RazonSocial').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Ingresa tu Razón Social',
          icon: 'warning'
        });
      }else if(this.myForm.get('RegimenFiscal').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Selecciona tu Régimen Fiscal',
          icon: 'warning'
        });
      }else if(this.myForm.get('CP').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Ingresa el Código Postal de tu domicilio',
          icon: 'warning'
        });
      }else if(!this.myForm.value.zipcode_valid){
        Swal.fire({
          title: 'Warning',
          text: 'Código Postal no disponible en el catálogo',
          icon: 'warning'
        });
      }else if(!pass_valid){
        Swal.fire({
          title: 'Warning',
          text: 'Los passwords son diferentes',
          icon: 'warning'
        });
      }else if(this.myForm.get('key').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Adjunta tu Clave privada (.key)',
          icon: 'warning'
        });
      }else if(this.myForm.get('cer').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Adjunta tu Certificado (.cer)',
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

      if (this.accion == 1) {
        //this.crear();
        this.editar();
      }/*else if (this.accion == 1) {
        this.editar();
      }*/
      
    }
  }

  editar(): void {
    
    var datos = {
      token : this.token_internow,
      Rfc : this.myForm.value.Rfc,
      RazonSocial : this.myForm.value.RazonSocial,
      RegimenFiscal : this.myForm.value.RegimenFiscal,
      CP : this.myForm.value.CP,
      //cer : this.myForm.value.cer,
      //key : this.myForm.value.key,
      pass : this.myForm.value.pass,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`cfdi/put_empresa/${ this.cliente.cfdi_empresa.id }`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente.cfdi_empresa = data.empresa;

        setTimeout(()=>{
          Swal.fire({
            title: 'Info',
            text: '¡Ahora puedes experimentar las capacidades de nuestra IA!',
            icon: 'info',
            showCancelButton: true,
            cancelButtonText: 'Cancelar',
            confirmButtonText: 'Aceptar',
            allowOutsideClick: false,
          }).then((result) => {
            if (result.isConfirmed) {
              that.openBot();
            } /*else if (result.dismiss === Swal.DismissReason.cancel) {
              // Acción a ejecutar cuando se hace clic en Cancelar
              console.log('Cancelar');
            }*/
          });
        },1000);


      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  validarZipcode (zipcode) : Observable<string> {
    let cp = '';
    return Observable.create(observer => {

      var that = this;

      this.api_serv.getQuery(`cfdi/get_codigo_postal/`+zipcode )
      .subscribe({
        next(data : any) {
          console.log(data);
          cp = data.cp.id;

          observer.next(cp);
          observer.complete();
        },
        error(msg) {
          console.log(msg);
          that.tratarError(msg);

          observer.error(cp);
          observer.complete();

        }
      });

    });

  }

  getCatalogoRegimen() {
    var that = this;

    this.api_serv.getQuery(`cfdi/get_catalogo_regimen`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.catalogoRegimenFiscal = data.catalogoRegimenFiscal;
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  cargarKey(){
    this.fileInputKey.nativeElement.click();
  }

  capturarFileKey(event): any {
    const archivoCapturado = event.target.files[0];

    this.archivos.push(archivoCapturado)
    // 
    // console.log(event.target.files);

    setTimeout(()=>{
      this.subirArchivo(1);
    },200);
  }

  cargarCer(){
    this.fileInputCer.nativeElement.click();
  }

  capturarFileCer(event): any {
    const archivoCapturado = event.target.files[0];

    this.archivos.push(archivoCapturado)
    // 
    // console.log(event.target.files);

    setTimeout(()=>{
      this.subirArchivo(2);
    },200);
  }

  /**
   * Limpiar archivo
   */
  clearArchivo(): any {
    this.archivos = [];
  }

  /**
   * Subir archivo
   */
  subirArchivo(flag): any {
    try {
      const formularioDeDatos = new FormData();
      /* this.archivos.forEach(archivo => {
        formularioDeDatos.append('files', archivo)
      }) */

      let ext = null;
      if(flag == 1){
        ext = '.key';
      }else if(flag == 2){
        ext = '.cer';
      }

      if (this.archivos.length > 0) {
        formularioDeDatos.append('token', this.token_internow); 
        formularioDeDatos.append('archivo', this.archivos[0]);        
        formularioDeDatos.append('ext', ext); 
        formularioDeDatos.append('empresa_id', this.cliente.cfdi_empresa.id);     

        Swal.fire({
          title: 'Espere',
          text: 'Subiendo archivo',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();

        var that = this;
      
        this.api_serv.postQueryUpload('cfdi/upload_certificado', formularioDeDatos)
        .subscribe({
          next(data : any) {
            //console.log(data);
            console.log('Respuesta del servidor', data);
            
            if(flag == 1){
              that.myForm.patchValue({key : data.url});
            }else if(flag == 2){
              that.myForm.patchValue({cer : data.url});
            }

            that.clearArchivo();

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

      }else{

        Swal.fire({
          title: 'Warning',
          text: 'Seleccione un archivo',
          icon: 'warning'
        });

      }

    } catch (e) {
      this.loading = false;
      console.log('ERROR', e);
    }
  }

  toggleDescuentosSelection(){
    this.flag_descuento = !this.flag_descuento;
    console.log(`Status changed to ${this.flag_descuento}`);
    // Agrega aquí la lógica que deseas ejecutar al cambiar el estado del switch

    var datos = {
      token : this.token_internow,
      flag_descuento : (this.flag_descuento)?1:0,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`cfdi/put_empresa/${ this.cliente.cfdi_empresa.id }`, datos)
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
        that.flag_descuento = !that.flag_descuento;
        that.tratarError(msg);
      }
    });
  }

  toggleRetencionesSelection(){
    this.flag_retencion = !this.flag_retencion;
    console.log(`Status changed to ${this.flag_retencion}`);
    // Agrega aquí la lógica que deseas ejecutar al cambiar el estado del switch

    var datos = {
      token : this.token_internow,
      flag_retencion : (this.flag_retencion)?1:0,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`cfdi/put_empresa/${ this.cliente.cfdi_empresa.id }`, datos)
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
        that.flag_retencion = !that.flag_retencion;
        that.tratarError(msg);
      }
    });
  }

  toggleProductoSelection(){
    let flag_producto_aux = !this.flag_producto;

    if(!flag_producto_aux){
      this.flag_producto = flag_producto_aux;
      this.setFlagProducto();
    }else{
      this.catalogoClaveProdServ = [];
      this.catalogoClaveUnidad = [];
      this.cargarDataFormProducto();
      this.openLg(this.modalProducto);

      setTimeout(()=>{
        if(this.cliente.cfdi_empresa.producto.mi_clave_prod_serv){
          this.myFormProducto.patchValue({claveProd : this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.id});
          this.myFormProducto.patchValue({textoProd : this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.texto});
          //this.myFormProducto.patchValue({prodCompuesto : this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.id+' - '+this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.texto});
        }else{
          this.myFormProducto.patchValue({claveProd : ''});
          this.myFormProducto.patchValue({textoProd : ''});
          //this.myFormProducto.patchValue({prodCompuesto : ''}); 
        }

        if(this.cliente.cfdi_empresa.producto.mi_clave_unidad){
          this.myFormProducto.patchValue({claveUnidad : this.cliente.cfdi_empresa.producto.mi_clave_unidad.id});
          this.myFormProducto.patchValue({textoUnidad : this.cliente.cfdi_empresa.producto.mi_clave_unidad.texto});
          //this.myFormProducto.patchValue({unidadCompuesto : this.cliente.cfdi_empresa.producto.mi_clave_unidad.id+' - '+this.cliente.cfdi_empresa.producto.mi_clave_unidad.texto});
        }else{
          this.myFormProducto.patchValue({claveUnidad : ''});
          this.myFormProducto.patchValue({textoUnidad : ''});
          //this.myFormProducto.patchValue({unidadCompuesto : ''});
        }
      },150);
    } 
  }

  setFlagProductoOff(){
    this.flag_producto = false;
  }

  setFlagProducto(){

    var datos = {
      token : this.token_internow,
      flag_producto : (this.flag_producto)?1:0,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`cfdi/put_empresa/${ this.cliente.cfdi_empresa.id }`, datos)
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
        that.flag_producto = !that.flag_producto;
        that.tratarError(msg);
      }
    });
  }

  guardarProducto(): void {
    console.log( this.myFormProducto );

    if ( this.myFormProducto.invalid ) {

      if(this.myFormProducto.get('prodCompuesto').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Ingresa la Clave de Producto o Servicio',
          icon: 'warning'
        });
      }else if(this.myFormProducto.get('unidadCompuesto').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Ingresa la Clave de Unidad',
          icon: 'warning'
        });
      }

      return Object.values( this.myFormProducto.controls ).forEach( control => {
        
        if ( control instanceof FormGroup ) {
          Object.values( control.controls ).forEach( control => control.markAsTouched() );
        } else {
          control.markAsTouched();
        }
 
      });
     
    }else{

      this.configProducto();
      
    }
  }

  configProducto(){
    
    var datos = {
      token : this.token_internow,
      ClaveProdServ : this.myFormProducto.value.claveProd,
      ClaveUnidad : this.myFormProducto.value.claveUnidad,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.putQuery(`cfdi/put_producto_por_defecto/${ this.cliente.cfdi_empresa.id }`, datos)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.modalService.dismissAll();
        
        // Swal.fire({
        //   title: 'Info',
        //   text: data.message,
        //   icon: 'info',
        // });

        that.getCliente();

      },
      error(msg) {
        console.log(msg);
        that.flag_producto = false;
        that.tratarError(msg);
      }
    });
  }

  crearFormProducto() {

    this.myFormProducto = this.fb.group({
      claveProd  : ['', [ Validators.required, Validators.minLength(3), Validators.maxLength(8) ]  ],
      textoProd  : ['', [ Validators.required, Validators.minLength(3), Validators.maxLength(100) ]  ],
      claveUnidad  : ['', [ Validators.required, Validators.minLength(3), Validators.maxLength(3) ]  ],
      textoUnidad  : ['Pieza', [ Validators.required, Validators.minLength(3), Validators.maxLength(105) ]  ],
      prodCompuesto  : ['', [ Validators.required, Validators.minLength(3), Validators.maxLength(100) ]  ],
      unidadCompuesto  : ['H87-Pieza', [ Validators.required, Validators.minLength(3), Validators.maxLength(110) ]  ],
    });     
       
  }

  cargarDataFormProducto(){

    if(this.cliente.cfdi_empresa.producto.mi_clave_prod_serv){
      this.myFormProducto.patchValue({claveProd : this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.id});
      this.myFormProducto.patchValue({textoProd : this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.texto});
      this.myFormProducto.patchValue({prodCompuesto : this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.id+' - '+this.cliente.cfdi_empresa.producto.mi_clave_prod_serv.texto});
    }else{
      this.myFormProducto.patchValue({claveProd : ''});
      this.myFormProducto.patchValue({textoProd : ''});
      this.myFormProducto.patchValue({prodCompuesto : ''}); 
    }

    if(this.cliente.cfdi_empresa.producto.mi_clave_unidad){
      this.myFormProducto.patchValue({claveUnidad : this.cliente.cfdi_empresa.producto.mi_clave_unidad.id});
      this.myFormProducto.patchValue({textoUnidad : this.cliente.cfdi_empresa.producto.mi_clave_unidad.texto});
      this.myFormProducto.patchValue({unidadCompuesto : this.cliente.cfdi_empresa.producto.mi_clave_unidad.id+' - '+this.cliente.cfdi_empresa.producto.mi_clave_unidad.texto});
    }else{
      this.myFormProducto.patchValue({claveUnidad : ''});
      this.myFormProducto.patchValue({textoUnidad : ''});
      this.myFormProducto.patchValue({unidadCompuesto : ''});
    }
    
  }

  get prodCompuestoNoValido() {
    return this.myFormProducto.get('prodCompuesto').invalid && this.myFormProducto.get('prodCompuesto').touched
  }

  get unidadCompuestoNoValido() {
    return this.myFormProducto.get('unidadCompuesto').invalid && this.myFormProducto.get('unidadCompuesto').touched
  }

  crearListenersFormProducto(){

    this.myFormProducto.get('prodCompuesto').valueChanges.subscribe( valor => {
      if(valor.length >= 3){
        this.getCataogoProductos(valor);        
      }else{
        this.catalogoClaveProdServ = [];
      }

      this.myFormProducto.patchValue({claveProd : ''});
      this.myFormProducto.patchValue({textoProd : ''});
    });

    this.myFormProducto.get('unidadCompuesto').valueChanges.subscribe( valor => {
      if(valor.length >= 2){
        this.getCataogoUnidades(valor);        
      }else{
        this.catalogoClaveUnidad = [];
      }

      this.myFormProducto.patchValue({claveUnidad : ''});
      this.myFormProducto.patchValue({textoUnidad : ''});
    });

  }

  getCataogoProductos(termino): void {

    //this.loading = true;    
    var that = this;
    this.api_serv.getQuery(`cfdi/get_catalogo_productos?termino=${ termino }`)
    .subscribe({
      next(data : any) {
        console.log(data);         
        that.catalogoClaveProdServ = data.catalogoClaveProdServ;   
        //that.loading = false;    
      },
      error(msg) {
        console.log(msg);
        //that.loading = false;
        //that.tratarError(msg);
      }
    });

  }

  changeSetclaveprodserv(event){
    //console.log(event);
    for (var i = 0; i < this.catalogoClaveProdServ.length; ++i) {
      if(this.catalogoClaveProdServ[i].id == event){
        this.myFormProducto.patchValue({prodCompuesto : this.catalogoClaveProdServ[i].id+' - '+this.catalogoClaveProdServ[i].texto});
        this.myFormProducto.patchValue({claveProd : this.catalogoClaveProdServ[i].id});
        this.myFormProducto.patchValue({textoProd : this.catalogoClaveProdServ[i].texto});
        this.catalogoClaveProdServ = [];
      }
    }  
  }

  getCataogoUnidades(termino): void {

    //this.loading = true;    
    var that = this;
    this.api_serv.getQuery(`cfdi/get_catalogo_unidades?termino=${ termino }`)
    .subscribe({
      next(data : any) {
        console.log(data);         
        that.catalogoClaveUnidad = data.catalogoClaveUnidad;   
        //that.loading = false;    
      },
      error(msg) {
        console.log(msg);
        //that.loading = false;
        //that.tratarError(msg);
      }
    });

  }

  changeSetClaveMedida(event){
    //console.log(event);
    for (var i = 0; i < this.catalogoClaveUnidad.length; ++i) {
      if(this.catalogoClaveUnidad[i].id == event){
        this.myFormProducto.patchValue({unidadCompuesto : this.catalogoClaveUnidad[i].id+' - '+this.catalogoClaveUnidad[i].texto});
        this.myFormProducto.patchValue({claveUnidad : this.catalogoClaveUnidad[i].id});
        this.myFormProducto.patchValue({textoUnidad : this.catalogoClaveUnidad[i].texto});
        this.catalogoClaveUnidad = [];
      }
    }  
  }

  blurProdCompuesto(){
    setTimeout(()=>{
      if(this.myFormProducto.value.claveProd == ''){
        this.myFormProducto.patchValue({prodCompuesto : ''});
      }  
    },150);    
  }

  blurUnidadCompuesto(){
    setTimeout(()=>{
      if(this.myFormProducto.value.claveUnidad == ''){
        this.myFormProducto.patchValue({unidadCompuesto : ''});
      }
    },150);
  }

  openBot(){

    let texto = '';

    texto = '¡Hola! ¿Cuáles son tus habilidades?';

    texto = texto.replace(/#/g, "%23");
    texto = texto.replace(/&/g, "%26");

    var objeto_window_referencia;
    var configuracion_ventana = "menubar=yes,location=yes,resizable=yes,scrollbars=yes,status=yes";

    //let telefono = '15550278778'; //Bot Freddy
    let telefono = '527751936000'; //Bot Internow

    objeto_window_referencia = window.open("https://wa.me/"+telefono+"?text="+texto, "WhatsApp", configuracion_ventana);

  }

}
