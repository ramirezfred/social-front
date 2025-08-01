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
  selector: 'app-cfdi-store-factura-bot',
  templateUrl: './cfdi-store-factura-bot.component.html',
  styleUrls: ['./cfdi-store-factura-bot.component.scss']
})
export class CfdiStoreFacturaBotComponent implements OnInit, OnDestroy {

	private data:any;
	public loading = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  myForm: FormGroup;
  myFormConcepto: FormGroup;
  accion : any = null; //0=crear 1=editar

  token_internow = "";

  cliente_id : any = null;

  cliente = null;
  empresa : any = '';

  flag_descuento = null;
  flag_objetoImp = null;
  flag_retencion = null;
  flag_producto = null;


  catalogoFormaPago = [];
  catalogoMetodoPago = [];
  catalogoRegimenFiscal = [];
  catalogoUsoCfdi = [];
  catalogoClaveProdServ = [];
  catalogoClaveUnidad = [];

  clientes = [];
  clientes_all = [];

  flag_new_concepto = false;

  conceptos = [];

  //Totales
  Subtotal = 0;
  Descuento = 0;
  Total = 0;
  TotalImpuestosTrasladados = 0;
  TotalImpuestosRetenidos = 0;

  flag_edit_concepto = false;
  concepto_id = null;

  flag_publico = false;

  factura_id = null;
  listado = [];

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

    this.crearFormulario(0);
    this.crearListenersForm();

    this.crearFormularioConcepto();
    this.crearListenersFormConcepto();


    this.activatedRoute.params.subscribe( params => {
      console.log( params['cliente_id'] );

      this.cliente_id = params['cliente_id'];
      this.token_internow = params['token'];

    });

  }

  ngOnInit() {
    
    if(this.cliente_id && this.token_internow){
      this.getCliente();
      this.getCatalogoMetodoPago();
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

        that.setGradiente(that.cliente.color_a, that.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(that.cliente.logo);

        Swal.close ();

        that.getCatalogoFormaPago();
        that.getAllClientes();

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

      this.accion = accion;
      this.myForm = this.fb.group({

        //comprobante
        //Tipo : 1 factura neta 2 factura mas iba
        Tipo  : ['2', [ Validators.required ]  ],
        FormaPago  : ['', [ Validators.required ]  ],
        MetodoPago  : ['', [ Validators.required ]  ],

        //receptor
        Rfc  : ['', [ Validators.required, Validators.compose([Validators.minLength(12),Validators.maxLength(13)]), Validators.pattern('^[0-9A-Z]+$') ]  ],
        Nombre  : ['', [ Validators.required, Validators.maxLength(250) ]  ],
        DomicilioFiscalReceptor  : ['', [ Validators.required, Validators.compose([Validators.minLength(5),Validators.maxLength(5)]), Validators.pattern('^[0-9]+$') ]  ],
        RegimenFiscalReceptor  : ['', [ Validators.required ]  ],
        UsoCFDI  : ['', [ Validators.required ]  ],
        Email : ['', [ Validators.required, Validators.maxLength(100), Validators.pattern('[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,3}$') ]  ],
        rfc_valid  : [false],
        zipcode_valid  : [false],
        flag_actualizar  : [false],
        radios_cliente  : [''],
        cliente_id  : [''],

        //retenciones
        flag_retenciones : [false],
        TasaIva : [0],
        TasaIsr : [0],
        
      });    
    
    }
    
  }

  crearListenersForm(){

    this.myForm.get('Rfc').valueChanges.subscribe( valor => {

      if(valor.length != 12 && valor.length != 13){
        this.myForm.patchValue({rfc_valid : false});
      }else{
        this.myForm.patchValue({rfc_valid : true});
      }

      if(valor.length >= 3){
        this.getClientesRfc(valor);        
      }else{
        this.clientes = [];
      }

      if(valor == 'XAXX010101000'){

        this.myForm.patchValue({MetodoPago : 2}); //Pago en una sola exhibición

        this.myForm.patchValue({Nombre : 'PUBLICO EN GENERAL'}); //Pago en una sola exhibición
        this.myForm.patchValue({DomicilioFiscalReceptor : this.cliente.cfdi_empresa.CP});
        this.myForm.patchValue({RegimenFiscalReceptor : 616}); //Sin obligaciones fiscales
        this.myForm.patchValue({UsoCFDI : 24}); //Sin efectos fiscales
        

        //desactivar retenciones
        this.myForm.patchValue({flag_retenciones : false});
        this.myForm.patchValue({TasaIva : 0});
        this.myForm.patchValue({TasaIsr : 0});

        this.conceptos = [];
        this.cancelarConcepto();

        this.flag_publico = true;
      }else{
        this.flag_publico = false;
      }

    });

    this.myForm.get('DomicilioFiscalReceptor').valueChanges.subscribe( valor => {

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

    this.myForm.get('Tipo').valueChanges.subscribe( valor => {

      this.conceptos = [];
      this.cancelarConcepto();

    });

    this.myForm.get('TasaIva').valueChanges.subscribe( valor => {

      this.conceptos = [];
      this.cancelarConcepto();

    });

    this.myForm.get('TasaIsr').valueChanges.subscribe( valor => {

      this.conceptos = [];
      this.cancelarConcepto();

    });
  }

  rfcKeyup(){
    let mayus = this.myForm.value.Rfc;
    mayus = mayus.toString().toUpperCase();
    this.myForm.patchValue({Rfc : mayus});
  }

  razonSocialKeyup(){
    let mayus = this.myForm.value.Nombre;
    mayus = mayus.toString().toUpperCase();
    this.myForm.patchValue({Nombre : mayus});
  }

  blurRfc(){
    setTimeout(()=>{
      if(this.myForm.value.Rfc == 'XAXX010101000'){
        this.myForm.patchValue({MetodoPago : 2}); //Pago en una sola exhibición

        this.myForm.patchValue({Nombre : 'PUBLICO EN GENERAL'}); //Pago en una sola exhibición
        this.myForm.patchValue({DomicilioFiscalReceptor : this.cliente.cfdi_empresa.CP});
        this.myForm.patchValue({RegimenFiscalReceptor : 616}); //Sin obligaciones fiscales
        this.myForm.patchValue({UsoCFDI : 24}); //Sin efectos fiscales
        

        //desactivar retenciones
        this.myForm.patchValue({flag_retenciones : false});
        this.myForm.patchValue({TasaIva : 0});
        this.myForm.patchValue({TasaIsr : 0});

        this.conceptos = [];
        this.cancelarConcepto();

        this.flag_publico = true;

      }else{
        this.flag_publico = false;
      }  
    },150);    
  }

  cargarDataMyForm(){
    this.myForm.patchValue({Tipo : '2'}); //Mas Iva
    this.myForm.patchValue({FormaPago : ''});
    this.myForm.patchValue({MetodoPago : ''});

    this.myForm.patchValue({Rfc : ''});
    this.myForm.patchValue({Nombre : ''});
    this.myForm.patchValue({DomicilioFiscalReceptor : ''});
    this.myForm.patchValue({RegimenFiscalReceptor : ''});
    this.myForm.patchValue({UsoCFDI : ''});
    this.myForm.patchValue({Email : ''});
    this.myForm.patchValue({rfc_valid : false});
    this.myForm.patchValue({zipcode_valid : false});
    this.myForm.patchValue({flag_actualizar : false});
    this.myForm.patchValue({radios_cliente : ''});
    this.myForm.patchValue({cliente_id : ''});

    this.myForm.patchValue({flag_retenciones : false});
    this.myForm.patchValue({TasaIva : 0});
    this.myForm.patchValue({TasaIsr : 0});

    this.flag_publico = false;

    Object.values( this.myForm.controls ).forEach( control => {
        
      if ( control instanceof FormGroup ) {
        Object.values( control.controls ).forEach( control => control.markAsUntouched() );
      } else {
        control.markAsUntouched();
      }

    });

  }

  get FormaPagoNoValido() {
    return this.myForm.get('FormaPago').invalid && this.myForm.get('FormaPago').touched;
  }

  get MetodoPagoNoValido() {
    return this.myForm.get('MetodoPago').invalid && this.myForm.get('MetodoPago').touched;
  }

  get RfcNoValido() {
    return this.myForm.get('Rfc').invalid && this.myForm.get('Rfc').touched;
  }

  get NombreNoValido() {
    return this.myForm.get('Nombre').invalid && this.myForm.get('Nombre').touched;
  }

  get DomicilioFiscalReceptorNoValido() {
    return this.myForm.get('DomicilioFiscalReceptor').invalid && this.myForm.get('DomicilioFiscalReceptor').touched;
  }

  get RegimenFiscalReceptorNoValido() {
    return this.myForm.get('RegimenFiscalReceptor').invalid && this.myForm.get('RegimenFiscalReceptor').touched;
  }

  get UsoCFDINoValido() {
    return this.myForm.get('UsoCFDI').invalid && this.myForm.get('UsoCFDI').touched;
  }

  get EmailNoValido() {
    return this.myForm.get('Email').invalid && this.myForm.get('Email').touched;
  }

  guardar(): void {
    console.log( this.myForm );

    if (this.myForm.invalid || !this.myForm.value.zipcode_valid) {

      if(!this.myForm.value.zipcode_valid){
        Swal.fire({
          title: 'Warning',
          text: 'Código Postal no disponible en el catálogo',
          icon: 'warning'
        });
      }else{
        Swal.fire({
          title: 'Warning',
          text: 'Completa los campos requeridos',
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

      this.timbrar();
      
    }
  }

  timbrar(): void {

    Swal.fire({
      title: '¿Está seguro?',
      text: `Está seguro que desea timbrar`,
      icon: 'question',
      showConfirmButton: true,
      showCancelButton: true
    }).then( resp => {

      if ( resp.value ) {
    
        var datos = {
          token : this.token_internow,

          //comprobante
          Tipo  : this.myForm.value.Tipo,
          FormaPago  : this.myForm.value.FormaPago,
          MetodoPago  : this.myForm.value.MetodoPago,

          //receptor
          Rfc  : this.myForm.value.Rfc,
          Nombre  : this.myForm.value.Nombre,
          DomicilioFiscalReceptor  : this.myForm.value.DomicilioFiscalReceptor,
          RegimenFiscalReceptor  : this.myForm.value.RegimenFiscalReceptor,
          UsoCFDI  : this.myForm.value.UsoCFDI,
          Email : this.myForm.value.Email,
          flag_cliente : this.myForm.value.flag_actualizar, // '' = no hacer nada 1 = actualizar 2 = crear
          cliente_id : this.myForm.value.cliente_id,

          //retenciones
          TasaIva : this.myForm.value.TasaIva,
          TasaIsr : this.myForm.value.TasaIsr,

          //conceptos
          conceptos : JSON.stringify(this.conceptos),

          //totales
          Subtotal : this.Subtotal,
          Descuento : this.Descuento,
          Total : this.Total,
        };

        this.factura_id = null;
        this.listado = [];

        Swal.fire({
          title: 'Espere',
          text: 'Ejecutando',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();

        var that = this;

        this.api_serv.postQuery(`cfdi/timbrar_desde_panel/${ this.cliente.cfdi_empresa.id }`, datos)
        .subscribe({
          next(data : any) {
            console.log(data);

            Swal.fire({
              title: 'Info',
              text: data.message,
              icon: 'info',
            });

            that.cargarDataMyForm();
            that.conceptos = [];
            that.cancelarConcepto();

            that.factura_id = data.factura_id;
            that.getFactura();
            that.getAllClientes();

          },
          error(msg) {
            console.log(msg);
            that.getAllClientes();
            that.tratarError(msg);

          }
        });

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

  getCatalogoFormaPago() {
    var that = this;

    this.api_serv.getQuery(`cfdi/get_catalogo_forma_pago`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.catalogoFormaPago = data.catalogoFormaPago;
        that.getCatalogoUsoCfdi();
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  getCatalogoMetodoPago() {
    var that = this;

    this.api_serv.getQuery(`cfdi/get_catalogo_metodo_pago`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.catalogoMetodoPago = data.catalogoMetodoPago;
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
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

  getCatalogoUsoCfdi() {
    var that = this;

    this.api_serv.getQuery(`cfdi/get_catalogo_uso_cfdi`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.catalogoUsoCfdi = data.catalogoUsoCfdi;
        that.getCatalogoRegimen();
      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  getClientesRfc(termino): void {

    //this.loading = true;    
    var that = this;
    this.api_serv.getQuery(`cfdi/get_clientes_rfc?empresa_id=${ this.cliente.cfdi_empresa.id }&termino=${ termino }`)
    .subscribe({
      next(data : any) {
        console.log(data);         
        that.clientes = data.clientes;   
        //that.loading = false;    
      },
      error(msg) {
        console.log(msg);
        //that.loading = false;
        //that.tratarError(msg);
      }
    });

  }

  changeSetRfc(event){
    //console.log(event);
    for (var i = 0; i < this.clientes.length; ++i) {
      if(this.clientes[i].id == event){
        this.myForm.patchValue({Rfc : this.clientes[i].Rfc});
        this.myForm.patchValue({Nombre : this.clientes[i].Nombre});
        this.myForm.patchValue({DomicilioFiscalReceptor : this.clientes[i].DomicilioFiscalReceptor});
        this.myForm.patchValue({RegimenFiscalReceptor : this.clientes[i].RegimenFiscalReceptor});
        this.myForm.patchValue({UsoCFDI : this.clientes[i].UsoCFDI});
        this.myForm.patchValue({Email : this.clientes[i].Email});
        this.myForm.patchValue({flag_actualizar : true});
        this.myForm.patchValue({radios_cliente : ''});
        this.myForm.patchValue({cliente_id : this.clientes_all[i].id});

        this.clientes = [];
      }
    }  
  }

  getAllClientes(): void {

    this.clientes_all = [];

    //this.loading = true;    
    var that = this;
    this.api_serv.getQuery(`cfdi/get_clientes_all?empresa_id=${ this.cliente.cfdi_empresa.id }`)
    .subscribe({
      next(data : any) {
        console.log(data);         
        that.clientes_all = data.clientes;   
        //that.loading = false;    
      },
      error(msg) {
        console.log(msg);
        //that.loading = false;
        //that.tratarError(msg);
      }
    });

  }

  changeSetReceptor(event){
    for (var i = 0; i < this.clientes_all.length; ++i) {
      if(this.clientes_all[i].id == event){
        this.myForm.patchValue({Rfc : this.clientes_all[i].Rfc});
        this.myForm.patchValue({Nombre : this.clientes_all[i].Nombre});
        this.myForm.patchValue({DomicilioFiscalReceptor : this.clientes_all[i].DomicilioFiscalReceptor});
        this.myForm.patchValue({RegimenFiscalReceptor : this.clientes_all[i].RegimenFiscalReceptor});
        this.myForm.patchValue({UsoCFDI : this.clientes_all[i].UsoCFDI});
        this.myForm.patchValue({Email : this.clientes_all[i].Email});
        this.myForm.patchValue({flag_actualizar : true});
        this.myForm.patchValue({radios_cliente : ''});
        this.myForm.patchValue({cliente_id : this.clientes_all[i].id});
      }
    }
  }

  newConcepto(){
    this.flag_new_concepto = true;
  }

  crearFormularioConcepto() {

    this.myFormConcepto = this.fb.group({

      ClaveProdServ  : ['', [ Validators.required ]  ],
      textoProd  : ['', [ Validators.required ]  ],
      prodCompuesto  : ['', [ Validators.required ]  ],

      Cantidad  : ['', [ Validators.required ]  ],

      ClaveUnidad  : ['', [ Validators.required ]  ],
      Unidad  : ['', [ Validators.required ]  ],
      unidadCompuesto  : ['', [ Validators.required ]  ],

      Descripcion  : ['', [ Validators.required, Validators.minLength(3), Validators.maxLength(250) ]  ],
      ValorUnitario  : ['', [ Validators.required ]  ],
      Importe  : ['', [ Validators.required ]  ],
      Descuento  : [''],
      ObjetoImp  : [1],
      ObjetoImpRet  : [0],

    }); 

    this.myFormConcepto.controls['Importe'].disable();    
    
  }

  cargarDataMyFormConcepto(){

    this.myFormConcepto.patchValue({ClaveProdServ : ''});
    this.myFormConcepto.patchValue({textoProd : ''});
    this.myFormConcepto.patchValue({prodCompuesto : ''});
    this.myFormConcepto.patchValue({Cantidad : ''});
    this.myFormConcepto.patchValue({ClaveUnidad : ''});
    this.myFormConcepto.patchValue({Unidad : ''});
    this.myFormConcepto.patchValue({unidadCompuesto : ''});
    this.myFormConcepto.patchValue({Descripcion : ''});
    this.myFormConcepto.patchValue({ValorUnitario : ''});
    this.myFormConcepto.patchValue({Importe : ''});
    this.myFormConcepto.patchValue({Descuento : ''});
    this.myFormConcepto.patchValue({ObjetoImp : 1});
    this.myFormConcepto.patchValue({ObjetoImpRet : 0});

    Object.values( this.myFormConcepto.controls ).forEach( control => {
        
      if ( control instanceof FormGroup ) {
        Object.values( control.controls ).forEach( control => control.markAsUntouched() );
      } else {
        control.markAsUntouched();
      }

    });

  }

  get DescripcionNoValido() {
    return this.myFormConcepto.get('Descripcion').invalid && this.myFormConcepto.get('Descripcion').touched
  }

  get prodCompuestoNoValido() {
    return this.myFormConcepto.get('prodCompuesto').invalid && this.myFormConcepto.get('prodCompuesto').touched
  }

  get unidadCompuestoNoValido() {
    return this.myFormConcepto.get('unidadCompuesto').invalid && this.myFormConcepto.get('unidadCompuesto').touched
  }

  get CantidadNoValido() {
    return this.myFormConcepto.get('Cantidad').invalid && this.myFormConcepto.get('Cantidad').touched
  }

  get ValorUnitarioNoValido() {
    return this.myFormConcepto.get('ValorUnitario').invalid && this.myFormConcepto.get('ValorUnitario').touched
  }

  get ImporteNoValido() {
    return this.myFormConcepto.get('Importe').invalid && this.myFormConcepto.get('Importe').touched
  }

  crearListenersFormConcepto(){

    this.myFormConcepto.get('prodCompuesto').valueChanges.subscribe( valor => {
      if(valor.length >= 3){
        this.getCataogoProductos(valor);        
      }else{
        this.catalogoClaveProdServ = [];
      }

      this.myFormConcepto.patchValue({ClaveProdServ : ''});
      this.myFormConcepto.patchValue({textoProd : ''});
    });

    this.myFormConcepto.get('unidadCompuesto').valueChanges.subscribe( valor => {
      if(valor.length >= 2){
        this.getCataogoUnidades(valor);        
      }else{
        this.catalogoClaveUnidad = [];
      }

      this.myFormConcepto.patchValue({ClaveUnidad : ''});
      this.myFormConcepto.patchValue({Unidad : ''});
    });

    this.myFormConcepto.get('Cantidad').valueChanges.subscribe( valor => {
      console.log(valor);
      if(valor !== null && valor >= 0){
        if(this.myFormConcepto.value.ValorUnitario !== null &&
          this.myFormConcepto.value.ValorUnitario !== '' &&
          this.myFormConcepto.value.ValorUnitario >= 0){
          let valorRedondeado = parseFloat(valor.toFixed(2));
          let Importe = valorRedondeado * parseFloat(this.myFormConcepto.value.ValorUnitario.toFixed(2));
          let ImporteRedondeado = parseFloat(Importe.toFixed(2));
          this.myFormConcepto.patchValue({Importe : ImporteRedondeado});
          console.log(ImporteRedondeado);
        }else{
          this.myFormConcepto.patchValue({Importe : ''});
        }       
      }else{
        this.myFormConcepto.patchValue({Importe : ''});
      }
    });

    this.myFormConcepto.get('ValorUnitario').valueChanges.subscribe( valor => {
      console.log(valor);
      if(valor !== null && valor >= 0){
        if(this.myFormConcepto.value.Cantidad !== null &&
          this.myFormConcepto.value.Cantidad !== '' &&
          this.myFormConcepto.value.Cantidad >= 0){
          let valorRedondeado = parseFloat(valor.toFixed(2));
          let Importe = valorRedondeado * parseFloat(this.myFormConcepto.value.Cantidad.toFixed(2));
          let ImporteRedondeado = parseFloat(Importe.toFixed(2));
          this.myFormConcepto.patchValue({Importe : ImporteRedondeado});
          console.log(ImporteRedondeado);
        }else{
          this.myFormConcepto.patchValue({Importe : ''});
        }       
      }else{
        this.myFormConcepto.patchValue({Importe : ''});
      }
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
        this.myFormConcepto.patchValue({prodCompuesto : this.catalogoClaveProdServ[i].id+' - '+this.catalogoClaveProdServ[i].texto});
        this.myFormConcepto.patchValue({ClaveProdServ : this.catalogoClaveProdServ[i].id_aux});
        this.myFormConcepto.patchValue({textoProd : this.catalogoClaveProdServ[i].texto});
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
        this.myFormConcepto.patchValue({unidadCompuesto : this.catalogoClaveUnidad[i].id+' - '+this.catalogoClaveUnidad[i].texto});
        this.myFormConcepto.patchValue({ClaveUnidad : this.catalogoClaveUnidad[i].id_aux});
        this.myFormConcepto.patchValue({Unidad : this.catalogoClaveUnidad[i].texto});
        this.catalogoClaveUnidad = [];
      }
    }  
  }

  blurProdCompuesto(){
    setTimeout(()=>{
      if(this.myFormConcepto.value.ClaveProdServ == ''){
        this.myFormConcepto.patchValue({prodCompuesto : ''});
      }  
    },150);    
  }

  blurUnidadCompuesto(){
    setTimeout(()=>{
      if(this.myFormConcepto.value.ClaveUnidad == ''){
        this.myFormConcepto.patchValue({unidadCompuesto : ''});
      }
    },150);
  }

  
  agregarConcepto(){
    console.log( this.myFormConcepto );

    if ( this.myFormConcepto.invalid) {

      return Object.values( this.myFormConcepto.controls ).forEach( control => {
        
        if ( control instanceof FormGroup ) {
          Object.values( control.controls ).forEach( control => control.markAsTouched() );
        } else {
          control.markAsTouched();
        }
 
      });
     
    }else{

      let CantidadRedondeado = parseFloat(this.myFormConcepto.value.Cantidad.toFixed(2));

      let ValorUnitarioRedondeado = parseFloat(this.myFormConcepto.value.ValorUnitario.toFixed(2));

      let DescuentoRedondeado = 0;
      if(this.myFormConcepto.value.Descuento === '' || this.myFormConcepto.value.Descuento === null || this.myFormConcepto.value.Descuento < 0){
        DescuentoRedondeado = 0;
      }else{
        DescuentoRedondeado = parseFloat(this.myFormConcepto.value.Descuento.toFixed(2));
      }

      let Importe = CantidadRedondeado * ValorUnitarioRedondeado;
      let ImporteRedondeado = parseFloat(Importe.toFixed(2));

      //Neta
      if(this.myForm.value.Tipo == '1'){
        let Base = ImporteRedondeado - DescuentoRedondeado;
        Importe = (Base / 1.16);
        ImporteRedondeado = parseFloat(Importe.toFixed(2));
      }

      let Descripcion = this.myFormConcepto.value.Descripcion;

      let DescripcionSinAcentos = Descripcion.normalize('NFD').replace(/[\u0300-\u036f]/g,"");

      //retenciones
      if(this.myForm.value.flag_retenciones){
        this.myFormConcepto.patchValue({ObjetoImpRet : 1});
      }else{
        this.myFormConcepto.patchValue({ObjetoImpRet : 0});
      }

      if(
        this.myForm.value.TasaIva === '' || 
        this.myForm.value.TasaIva === null ||
        this.myForm.value.TasaIva < 0
       ){
        this.myForm.patchValue({TasaIva : 0});
      }

      if(
        this.myForm.value.TasaIsr === '' || 
        this.myForm.value.TasaIsr === null ||
        this.myForm.value.TasaIsr < 0
       ){
        this.myForm.patchValue({TasaIsr : 0});
      }

      if(!this.flag_edit_concepto){
        this.conceptos.push(
          {
            id : Date.now().toString(),
            ClaveProdServ : this.myFormConcepto.value.ClaveProdServ,
            textoProd : this.myFormConcepto.value.textoProd,
            prodCompuesto : this.myFormConcepto.value.prodCompuesto,
            Cantidad : CantidadRedondeado,
            ClaveUnidad : this.myFormConcepto.value.ClaveUnidad,
            Unidad : this.myFormConcepto.value.Unidad,
            unidadCompuesto : this.myFormConcepto.value.unidadCompuesto,
            Descripcion : DescripcionSinAcentos,
            ValorUnitario : ValorUnitarioRedondeado,
            Importe : ImporteRedondeado,
            Descuento : DescuentoRedondeado,
            ObjetoImp : this.myFormConcepto.value.ObjetoImp,
            ObjetoImpRet : this.myFormConcepto.value.ObjetoImpRet,
          }
        );
      }else{
        for (var i = 0; i < this.conceptos.length; ++i) {

          if(this.conceptos[i].id == this.concepto_id){
            this.conceptos[i].ClaveProdServ = this.myFormConcepto.value.ClaveProdServ;
            this.conceptos[i].textoProd = this.myFormConcepto.value.textoProd;
            this.conceptos[i].prodCompuesto = this.myFormConcepto.value.prodCompuesto;
            this.conceptos[i].Cantidad = CantidadRedondeado;
            this.conceptos[i].ClaveUnidad = this.myFormConcepto.value.ClaveUnidad;
            this.conceptos[i].Unidad = this.myFormConcepto.value.Unidad;
            this.conceptos[i].unidadCompuesto = this.myFormConcepto.value.unidadCompuesto;
            this.conceptos[i].Descripcion = DescripcionSinAcentos;
            this.conceptos[i].ValorUnitario = ValorUnitarioRedondeado;
            this.conceptos[i].Importe = ImporteRedondeado;
            this.conceptos[i].Descuento = DescuentoRedondeado;
            this.conceptos[i].ObjetoImp = this.myFormConcepto.value.ObjetoImp;
            this.conceptos[i].ObjetoImpRet = this.myFormConcepto.value.ObjetoImpRet;
          }

        }
      }

      this.flag_edit_concepto = false;
      this.concepto_id = null;

      this.cargarDataMyFormConcepto();
      this.flag_new_concepto = false;

      this.calcularTotales();
      
    }
  }

  calcularTotales(){

    this.Subtotal = 0;
    this.Descuento = 0;
    this.Total = 0;
    this.TotalImpuestosTrasladados = 0;
    this.TotalImpuestosRetenidos = 0;

    for (var i = 0; i < this.conceptos.length; ++i) {

      if(this.conceptos[i].ObjetoImp == 1){
        let Base = this.conceptos[i].Importe - this.conceptos[i].Descuento;
        this.TotalImpuestosTrasladados = this.TotalImpuestosTrasladados + (Base * 0.16);
        this.TotalImpuestosTrasladados = parseFloat(this.TotalImpuestosTrasladados.toFixed(2));

        if(this.conceptos[i].ObjetoImpRet == 1){
          let retencionIva = Base * (this.myForm.value.TasaIva/100);
          retencionIva = parseFloat(retencionIva.toFixed(2));

          let retencionIsr = Base * (this.myForm.value.TasaIsr/100);
          retencionIsr = parseFloat(retencionIsr.toFixed(2));

          this.TotalImpuestosRetenidos = this.TotalImpuestosRetenidos + retencionIva + retencionIsr;

          this.TotalImpuestosRetenidos = parseFloat(this.TotalImpuestosRetenidos.toFixed(2));

        }
      }

      this.Subtotal = this.Subtotal + this.conceptos[i].Importe;
      this.Descuento = this.Descuento + this.conceptos[i].Descuento;

    }

    this.Subtotal = parseFloat(this.Subtotal.toFixed(2));
    this.Descuento = parseFloat(this.Descuento.toFixed(2));

    this.Total = this.Subtotal - this.Descuento + this.TotalImpuestosTrasladados - this.TotalImpuestosRetenidos;
  
    this.Total = parseFloat(this.Total.toFixed(2));
  }

  cancelarConcepto(){
    this.flag_edit_concepto = false;
    this.concepto_id = null;

    this.cargarDataMyFormConcepto();
    this.flag_new_concepto = false;

    this.calcularTotales();
  }

  editarConcepto(index, item){

    this.flag_edit_concepto = true;
    this.concepto_id = item.id;

    
    this.myFormConcepto.patchValue({prodCompuesto : item.prodCompuesto});
    this.myFormConcepto.patchValue({Cantidad : item.Cantidad});
    this.myFormConcepto.patchValue({unidadCompuesto : item.unidadCompuesto});
    this.myFormConcepto.patchValue({Descripcion : item.Descripcion});
    this.myFormConcepto.patchValue({ValorUnitario : item.ValorUnitario});
    this.myFormConcepto.patchValue({Importe : item.Importe});
    this.myFormConcepto.patchValue({Descuento : item.Descuento});
    this.myFormConcepto.patchValue({ObjetoImp : item.ObjetoImp});
    this.myFormConcepto.patchValue({ObjetoImpRet : item.ObjetoImpRet});

    setTimeout(()=>{
      this.myFormConcepto.patchValue({ClaveProdServ : item.ClaveProdServ});
      this.myFormConcepto.patchValue({textoProd : item.textoProd});
      this.myFormConcepto.patchValue({ClaveUnidad : item.ClaveUnidad});
      this.myFormConcepto.patchValue({Unidad : item.Unidad});
    },200);

    this.newConcepto();

  }

  eliminarConcepto(index, item){
    this.conceptos.splice(index, 1);
    this.calcularTotales();
  }

  toggleRetencionesSelection(){

    this.myForm.patchValue({flag_retenciones : !this.myForm.value.flag_retenciones});
    this.myForm.patchValue({TasaIva : 0});
    this.myForm.patchValue({TasaIsr : 0});

  }

  atras(){
    this.factura_id = null;
    this.listado = [];
  }

  getFactura(): void {
    
    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`cfdi/get_factura/${ this.factura_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.listado.push(data.factura);
        Swal.close ();

      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });

  }

  pdf (item){

    var objeto_window_referencia;
    var configuracion_ventana = "menubar=yes,location=yes,resizable=yes,scrollbars=yes,status=yes";
    objeto_window_referencia = window.open(item.archivo.pdf, "PDF", configuracion_ventana);

  }

  xml (item){

    var objeto_window_referencia;
    var configuracion_ventana = "menubar=yes,location=yes,resizable=yes,scrollbars=yes,status=yes";
    objeto_window_referencia = window.open(item.archivo.xml_archivo, "XML", configuracion_ventana);

  }

  

}
