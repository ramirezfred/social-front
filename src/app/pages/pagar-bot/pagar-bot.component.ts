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

import {NgbModal, ModalDismissReasons} from '@ng-bootstrap/ng-bootstrap';

import { LogoService } from '../../services/logo/logo.service';

declare var Conekta: any;

declare let paypal: any;

@Component({
  selector: 'app-pagar-bot',
  templateUrl: './pagar-bot.component.html',
  styleUrls: ['./pagar-bot.component.scss']
})
export class PagarBotComponent implements OnInit, OnDestroy {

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

  paymentForm: FormGroup;

  formErrors = {
      "number":"",
      "name":"",
      "exp_year":"",
      "exp_month":"",
      "cvc":""
  };
  public cargo = {
    "name" : "Cliente ChatBot",
    "email" : "hola@goopy.app",
    "phone": "",   
    "reference": 0,
    "random_key": 0,
    "token_id": "",
    "name_order": "Pago cliente ChatBot",
    "unit_price": 0,
    "quantity": "1",
    "amount": 0,
    "carrier": "Intenow Social",
    "street1": "Av. Central 111 2",
    "postal_code": "43612",
    "more_info": "Pago cliente ChatBot",
    "cliente_id": "",
    "last4": null,
    "brand": "",
    "cvv": "",
    "titular": "",
    "total": 0,
  };

  @ViewChild('paypal') paypalElement: ElementRef;
  planId: any;  
  subcripId: any; 

  pago = false;

  token_internow = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczpcL1wvYXBpc29jaWFsLmludGVybm93LmNvbS5teFwvYXBpXC9hdXRoXC9sb2dpblwvd2ViIiwiaWF0IjoxNjgyMDIzMzAwLCJleHAiOjE2ODIwNDEzMDAsIm5iZiI6MTY4MjAyMzMwMCwianRpIjoiQzN0SkpjenpOU3ZJNDBnUCIsInN1YiI6MTQsInBydiI6IjIzYmQ1Yzg5NDlmNjAwYWRiMzllNzAxYzQwMDg3MmRiN2E1OTc2ZjcifQ.8nRjNnwSTPnL6H1Gl8n0d-TBYSywcCKFjraSI5ndsPM";

  cliente = null;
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
              private logo_serv: LogoService,
    )
  {
    this.activatedRoute.params.subscribe( params => {
      console.log( params['cliente_id'] );

      this.cliente_id = params['cliente_id'];

      // //this.cargo.unit_price = (parseFloat(10)-1)*100; //Lo calculo en la API
      this.cargo.unit_price = (10 - 1)*100; //Lo calculo en la API
      this.cargo.amount = 100;
      this.cargo.cliente_id = this.cliente_id;
      this.cargo.total = 10; //Lo calculo en la API
      this.cargo.more_info = "Pago de Bot del cliente id "+this.cliente_id;

    });

    //produccion
    Conekta.setPublicKey('key_RpNuGt1gnj7kboEGh6AtXHs');
    //pruebas
    //Conekta.setPublicKey('key_LPgvccXbEvtt7tGH2Zzw94Q');

    //this.color_a = this.sesion_serv.getColorA();
    //this.color_b = this.sesion_serv.getColorB();

    this.crearFormPago();
    this.crearListenersFormPago();

    
  }

  ngOnInit() {
    if(this.cliente_id){
      this.getCliente(this.cliente_id);
    }

  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
    this.renderButtonPayPal();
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
    //bg-gradient-danger
  }

  getCliente(cliente_id){

    this.ressetInfo();
    this.existe = false;

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`bots_cliente/${ cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente = data.cliente;
        that.empresa = data.cliente.empresa;
        that.nombre = data.cliente.nombre;
        that.telefono = data.cliente.telefono;

        that.setGradiente(that.cliente.color_a, that.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(that.cliente.logo);

        if(data.cliente.pago==0 || data.cliente.pago==null){
          that.estado = 'No Pagado'
        }else if(data.cliente.pago==1){
          that.estado = 'Pagado'
        }

        that.existe = true;

        Swal.close ();

        that.initPagoConekta();
        that.getCostoBot();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  ressetInfo(){
    //cliente
    this.telefono =  null;
    this.nombre =  null;

    this.costo_bot =  null;
    this.estado =  null;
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
    //this.cargo.email = this.email;
    //this.cargo.phone = this.telefono.substring(this.telefono.length-10, this.telefono.length);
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

    this.cargo.phone = this.telefono.substring(this.telefono.length-10, this.telefono.length);

    this.api_serv.postQuery(`bots_conekta/order`, this.cargo)
    .subscribe({
      next(data : any) {
        console.log(data);

        if (data.conekta.object === 'order') {
          if (data.conekta.payment_status === "paid") {

            Swal.fire({
              title: 'Info',
              text: 'Pago procesado exitosamente...',
              icon: 'info',
            });

            that.estado = 'Pagado';
            let pay_next = data.cliente.pay_next_day+'/'+data.cliente.pay_next_month+'/'+data.cliente.pay_next_year;
            //that.pay_next = pay_next;
   
          }          
        }
        if (data.conekta.object === 'error') {
          Swal.fire({
            title: 'Error',
            text: data.conekta.details[0].message,
            icon: 'error'
          });
        } 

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

  getCostoBot() {
    this.costo_bot = null;
    var that = this;
    this.api_serv.getQuery(`sistema/costo_bot`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.costo_bot = data.costo_bot;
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
      cliente_id : this.cliente_id,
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

        Swal.fire({
          title: 'Info',
          text: 'Pago procesado exitosamente...',
          icon: 'info',
        });

        that.estado = 'Pagado';
        let pay_next = data.cliente.pay_next_day+'/'+data.cliente.pay_next_month+'/'+data.cliente.pay_next_year;
        //that.pay_next = pay_next;


      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });
  }

}
