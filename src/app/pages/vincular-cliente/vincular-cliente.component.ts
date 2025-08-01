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

import {NgbModal, ModalDismissReasons} from '@ng-bootstrap/ng-bootstrap';

import { LogoService } from '../../services/logo/logo.service';

@Component({
  selector: 'app-vincular-cliente',
  templateUrl: './vincular-cliente.component.html',
  styleUrls: ['./vincular-cliente.component.scss']
})
export class VincularClienteComponent implements OnInit, OnDestroy {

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
  @ViewChild('modalUser') modalUser : ElementRef;

  public previsualizacion: string;
  public archivos: any = [];
  imagen : any = null;

  service_description = '';
  servicios = [];

  horas = [];
  minutos = [];
  marca_id = null;
  marca_horario = [];
  allDias = false;

  @ViewChild('modalServicio') modalServicio : ElementRef;
  @ViewChild('modalHorario') modalHorario : ElementRef;

  @ViewChild('miDiv') miDiv: ElementRef;

  nombres_fuentes = [
    "Arial",
    "Helvetica",
    "Times New Roman",
    "Courier New",
    "Verdana",
    "Georgia",
    "Comic Sans MS",
    "Impact",
    "Arial Black",
    "Tahoma",
    "Trebuchet MS",
    "Palatino",
    "Garamond",
    "Bookman",
    "Copperplate",
    "Century Gothic",
    "Franklin Gothic",
    "Lucida Console",
    "Monaco",
    "Bodoni",
    "Futura",
    "Rockwell",
    "Brush Script",
    "Segoe UI",
    "Roboto",
    "Open Sans",
    "Lato",
    "Montserrat",
    "Raleway"
  ];

  token_internow = "";

  cliente_id : any = null;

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

    this.crearFormulario(0);

    for (var i = 0; i <= 23; ++i) {
      this.horas.push(i.toString().padStart(2,'0'));
    }
    for (var i = 0; i <= 59; ++i) {
      this.minutos.push(i.toString().padStart(2,'0'));
    }

    this.marca_horario = [
        {nombre : 'Lunes', hora : '12', minutos : '00', sel : false},
        {nombre : 'Martes', hora : '12', minutos : '00', sel : false},
        {nombre : 'Miércoles', hora : '12', minutos : '00', sel : false},
        {nombre : 'Jueves', hora : '12', minutos : '00', sel : false},
        {nombre : 'Viernes', hora : '12', minutos : '00', sel : false},
        {nombre : 'Sábado', hora : '12', minutos : '00', sel : false},
        {nombre : 'Domingo', hora : '12', minutos : '00', sel : false}
    ];

    this.activatedRoute.params.subscribe( params => {
      console.log( params['cliente_id'] );

      this.cliente_id = params['cliente_id'];
      this.token_internow = params['token'];

    });

  }

  ngOnInit() {
    
    if(this.cliente_id && this.token_internow){
      //cliente bot
      this.getCliente();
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
    this.modalService.open(content, { size: 'lg' });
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

    this.api_serv.getQuery(`bots_cliente/${ this.cliente_id }?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.cliente = data.cliente;
        that.empresa = data.cliente.empresa;

        that.setGradiente(that.cliente.color_a, that.cliente.color_b);
        that.logo_serv.logo_negocio$.emit(that.cliente.logo);

        that.cargarDataMyForm();

        Swal.close ();

        if(that.cliente.flag_marca_social_id != false){
          that.router.navigateByUrl('/vincularedes/'+that.cliente.flag_marca_social_id);
        }

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  aCrear(): void {
    this.accion = 0;
    this.crearFormulario(0);
    this.clearImage();

    this.servicios = []; 
    this.service_description = '';
  }

  //accion 0=crear 1=editar
  crearFormulario(accion : number = 0) {

    if (accion == 0) {

      this.accion = accion;
      this.myForm = this.fb.group({
        email  : ['', [ Validators.required, Validators.pattern('[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,3}$')] ],
        password  : [''],       
        password2  : [''],
        marca  : ['', [ Validators.required, Validators.minLength(3) ]  ],    
        logo  : ['', [ Validators.required, Validators.maxLength(250) ]  ],
        telefono  : ['', [ Validators.required, Validators.compose([Validators.minLength(10),Validators.maxLength(10)]), Validators.pattern('^[0-9]+$') ]  ],
        color_a  : ['#d6d9da', [ Validators.required, Validators.minLength(1) ]  ],
        color_b  : ['#618a9f', [ Validators.required, Validators.minLength(1) ]  ],
        color_c  : ['#1a2d4e', [ Validators.required, Validators.minLength(1) ]  ],
        color_aa  : [{value:'#d6d9da', disabled: true}, [ Validators.required, Validators.minLength(1) ]  ],
        color_bb  : [{value:'#618a9f', disabled: true}, [ Validators.required, Validators.minLength(1) ]  ],
        color_cc  : [{value:'#1a2d4e', disabled: true}, [ Validators.required, Validators.minLength(1) ]  ],
        font  : ['Arial', [ Validators.required, Validators.maxLength(250) ]  ],
      });    
    
    }
    
  }

  cargarDataMyForm(){
    this.myForm.patchValue({email : ''});
    this.myForm.patchValue({password : ''});
    this.myForm.patchValue({password2 : ''});
    this.myForm.patchValue({marca : this.cliente.empresa});
    this.myForm.patchValue({logo : this.cliente.logo});
    this.myForm.patchValue({telefono : ''});
    this.myForm.patchValue({color_a : this.cliente.color_a});
    this.myForm.patchValue({color_b : this.cliente.color_b});
    this.myForm.patchValue({color_c : this.cliente.color_c});
    this.myForm.patchValue({color_aa : this.cliente.color_a});
    this.myForm.patchValue({color_bb : this.cliente.color_b});
    this.myForm.patchValue({color_cc : this.cliente.color_c});
    this.myForm.patchValue({font : 'Arial'});

    Object.values( this.myForm.controls ).forEach( control => {
        
      if ( control instanceof FormGroup ) {
        Object.values( control.controls ).forEach( control => control.markAsUntouched() );
      } else {
        control.markAsUntouched();
      }

    });

    this.servicios = [];
  }

  emailKeyup(){
    let mayus = this.myForm.value.email;
    mayus = mayus.toString().toLowerCase();
    this.myForm.patchValue({email : mayus});
  }

  get emailNoValido() {
    return this.myForm.get('email').invalid && this.myForm.get('email').touched
  }

  get marcaNoValido() {
    return this.myForm.get('marca').invalid && this.myForm.get('marca').touched
  }

  get telefonoNoValido() {
    return this.myForm.get('telefono').invalid && this.myForm.get('telefono').touched
  }

  get color_aNoValido() {
    return this.myForm.get('color_a').invalid && this.myForm.get('color_a').touched;
  }

  get color_bNoValido() {
    return this.myForm.get('color_b').invalid && this.myForm.get('color_b').touched;
  }

  get color_cNoValido() {
    return this.myForm.get('color_c').invalid && this.myForm.get('color_c').touched;
  }

  guardar(): void {
    console.log( this.myForm );

    if ( this.myForm.invalid ) {

      let planificacion = false;
      for (var i = 0; i < this.marca_horario.length; ++i) {
        if(this.marca_horario[i].sel){
          planificacion = true;
        }
      }

      if(this.myForm.get('email').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Completa el campo Email',
          icon: 'warning'
        });
      }else if(this.myForm.get('telefono').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Completa el campo Teléfono',
          icon: 'warning'
        });
      }else if(this.myForm.get('marca').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Completa el campo Nombre de marca',
          icon: 'warning'
        });
      }else if (this.servicios.length == 0) {
        Swal.fire({
          title: 'Error',
          text: 'Debes tener configurado al menos un servicio',
          icon: 'error',
          //showCancelButton: true,
          //cancelButtonText: 'Cancelar',
          confirmButtonText: 'Aceptar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.open(this.modalServicio);
          } /*else if (result.dismiss === Swal.DismissReason.cancel) {
            // Acción a ejecutar cuando se hace clic en Cancelar
            console.log('Cancelar');
          }*/
        });

      }else if(this.myForm.get('logo').invalid){
        Swal.fire({
          title: 'Warning',
          text: 'Adjunta tu logo en formato PNG',
          icon: 'warning'
        });
      }else if(this.myForm.get('color_a').invalid || 
         this.myForm.get('color_b').invalid || 
         this.myForm.get('color_c').invalid
      ){
        Swal.fire({
          title: 'Warning',
          text: 'Selecciona los colores de tu marca',
          icon: 'warning'
        });
      }else if (!planificacion) {
        Swal.fire({
          title: 'Error',
          text: 'Debes seleccionar al menos un día para tus publicaciones',
          icon: 'error',
          //showCancelButton: true,
          //cancelButtonText: 'Cancelar',
          confirmButtonText: 'Aceptar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.openLg(this.modalHorario);
          } /*else if (result.dismiss === Swal.DismissReason.cancel) {
            // Acción a ejecutar cuando se hace clic en Cancelar
            console.log('Cancelar');
          }*/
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

      let planificacion = false;
      for (var i = 0; i < this.marca_horario.length; ++i) {
        if(this.marca_horario[i].sel){
          planificacion = true;
        }
      }

      if (this.servicios.length == 0) {
        Swal.fire({
          title: 'Error',
          text: 'Debes tener configurado al menos un servicio',
          icon: 'error',
          //showCancelButton: true,
          //cancelButtonText: 'Cancelar',
          confirmButtonText: 'Aceptar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.open(this.modalServicio);
          } /*else if (result.dismiss === Swal.DismissReason.cancel) {
            // Acción a ejecutar cuando se hace clic en Cancelar
            console.log('Cancelar');
          }*/
        });

      }else if (!planificacion) {
        Swal.fire({
          title: 'Error',
          text: 'Debes seleccionar al menos un día para tus publicaciones',
          icon: 'error',
          //showCancelButton: true,
          //cancelButtonText: 'Cancelar',
          confirmButtonText: 'Aceptar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.openLg(this.modalHorario);
          } /*else if (result.dismiss === Swal.DismissReason.cancel) {
            // Acción a ejecutar cuando se hace clic en Cancelar
            console.log('Cancelar');
          }*/
        });
      }else{
        if (this.accion == 0) {
          this.crear();
        }/*else if (this.accion == 1) {
          this.editar();
        }*/
      }
      
    }
  }

  crear(): void {
    
    var datos = {
      token : this.token_internow,
      email : this.myForm.value.email,
      password : this.myForm.value.email,
      telefono : this.myForm.value.telefono,
      marca : this.myForm.value.marca,
      logo : this.myForm.value.logo,
      servicios: JSON.stringify(this.servicios),
      horario: JSON.stringify(this.marca_horario),
      color_a : this.myForm.value.color_a,
      color_b : this.myForm.value.color_b,
      color_c : this.myForm.value.color_c,
      font : this.myForm.value.font,
      bot_cliente_id : this.cliente.id,
    };

    Swal.fire({
      title: 'Espere',
      text: 'Ejecutando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.api_serv.postQuery('usuarios/crear/marca', datos)
    .subscribe({
      next(data : any) {
        //console.log(data);
        
        that.myForm.reset({});
        that.servicios = [];
        that.ressetHorario();

        let marca_id = data.marca_id;
        Swal.close ();
        that.router.navigateByUrl('/vincularedes/'+marca_id);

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
        text: 'Debes tener configurado al menos un servicio',
        icon: 'warning'
      });

    }

    this.servicios.splice(index, 1);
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
        formularioDeDatos.append('token', this.token_internow); 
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

      }else{
        //alert('Seleccione una imagen');

        Swal.fire({
          title: 'Warning',
          text: 'Seleccione una imagen',
          icon: 'warning'
        });

      }

    } catch (e) {
      this.loading = false;
      console.log('ERROR', e);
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

  ressetHorario(){
    this.marca_horario = [
        {nombre : 'Lunes', hora : '12', minutos : '00', sel : false},
        {nombre : 'Martes', hora : '12', minutos : '00', sel : false},
        {nombre : 'Miércoles', hora : '12', minutos : '00', sel : false},
        {nombre : 'Jueves', hora : '12', minutos : '00', sel : false},
        {nombre : 'Viernes', hora : '12', minutos : '00', sel : false},
        {nombre : 'Sábado', hora : '12', minutos : '00', sel : false},
        {nombre : 'Domingo', hora : '12', minutos : '00', sel : false}
    ];
  }

  modelChangedA(event){
    //console.log(event);
    //p.style.color = event.target.value;
    this.myForm.patchValue({color_a : event});
    this.myForm.patchValue({color_aa : event});
    //this.color_a = this.myForm.value.color_a;
  }

  modelChangedB(event){
    //console.log(event);
    //p.style.color = event.target.value;
    this.myForm.patchValue({color_b : event});
    this.myForm.patchValue({color_bb : event});
    //this.color_b = this.myForm.value.color_b;
  }

  modelChangedC(event){
    //console.log(event);
    //p.style.color = event.target.value;
    this.myForm.patchValue({color_c : event});
    this.myForm.patchValue({color_cc : event});
    //this.color_c = this.myForm.value.color_c;
  }

 

}
