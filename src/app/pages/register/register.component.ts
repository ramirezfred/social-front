import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2, OnDestroy  } from '@angular/core';

//Mis imports
import { HttpClient } from '@angular/common/http';
import { APIService } from '../../services/API/API.service';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { SesionService } from '../../services/sesion/sesion.service';

import { FormGroup, FormBuilder, Validators, FormArray, NgForm } from '@angular/forms';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit {

  email= ''
  password='';
  telefono='';
  private data:any;
  public loading = false;
  submitted = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  acepto = false;

  constructor(private http: HttpClient,
              private api_serv: APIService,
              private router: Router,
              private sesion_serv: SesionService,
              private renderer2: Renderer2,
              private formBuilder: FormBuilder,)
  {
    // this.color_a = this.sesion_serv.getColorA();
    // this.color_b = this.sesion_serv.getColorB();
  }

  ngOnInit() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
  }

  setGradiente(Color_a : string = this.color_a, Color_b : string = this.color_b) : void {
    //style="background: linear-gradient(87deg, {{color_a}} 0, {{color_b}} 100%) !important;"
    const Gradiente = this.grad.nativeElement;
    //console.log(Gradiente);
    this.renderer2.setStyle(Gradiente, 'background', `linear-gradient(87deg, ${ Color_a } 0, ${ Color_b } 100%)`);
    //bg-gradient-danger
  }

  TerminosCondiciones(){
    this.router.navigateByUrl('/terminos-condiciones');
  }

  AvisoPrivacidad(){
    this.router.navigateByUrl('/aviso-privacidad');
  }

  Ingresar(){
    this.router.navigateByUrl('/login');
  }

  validarTelefono(numeroTelefono) {
    var regex = /^\d{10}$/;
    return regex.test(numeroTelefono);
  }

  Registrar(){

    if(
      this.email == '' ||
      this.password == '' ||
      this.telefono == '' 
      ){

        Swal.fire({
          title: 'Warning',
          text: 'Complete todos los campos',
          icon: 'warning'
        });

    }else if(!this.validarTelefono(this.telefono)){
      Swal.fire({
        title: 'Error',
        text: 'Teléfono inválido (10 digítos requeridos)',
        icon: 'error'
      });
    }else{

      this.loading = true;
      this.submitted = true;
     
      var datos= {
        email: this.email,
        password: this.password,
        telefono: this.telefono
      };

      Swal.fire({
        title: 'Espere',
        text: 'Registrando',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;

      this.api_serv.postQuery('usuarios', datos)
      .subscribe({
        next(data : any) {
          console.log(data);
          Swal.close ();
          that.router.navigateByUrl('/login');
        },
        error(msg) {
          console.log(msg);
          //console.log(msg.error.error);
          //alert(msg.error.error);

          Swal.fire({
            title: 'Error',
            text: msg.error.error,
            icon: 'error'
          });

        }
      });
    }
  }


}
