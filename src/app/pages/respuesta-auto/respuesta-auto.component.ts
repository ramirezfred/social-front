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

import { Location } from '@angular/common';

import * as XLSX from 'xlsx';

@Component({
  selector: 'app-respuesta-auto',
  templateUrl: './respuesta-auto.component.html',
  styleUrls: ['./respuesta-auto.component.scss']
})
export class RespuestaAutoComponent implements OnInit,  AfterViewInit {

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#f5365c";
  color_b = "#f56036";

  public user_email: string = '';
  public user_id: number = null;
  public user_telefono: string = '';

  meta_option = 'meta'; //produccion
  //meta_option = 'meta_sandbox'; //sandbox

  listado = [];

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
              private _location: Location
    ) {

      this.color_a = this.sesion_serv.getColorA();
      this.color_b = this.sesion_serv.getColorB();

     }

  ngOnInit() {
    this.user_email = this.sesion_serv.getUserEmail();
    this.user_id = this.sesion_serv.getUserId();
    this.user_telefono = this.sesion_serv.getUserTelefono();

  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);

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

  atras(){
    this._location.back();
  }

  cargarPost(){
    this.verPost('172946075737748');
  }

  verPost(post_id){
    var objeto_window_referencia;
    var configuracion_ventana = "menubar=yes,location=yes,resizable=yes,scrollbars=yes,status=yes";

    var link = '';

    link = 'https://www.facebook.com/'+post_id;

    objeto_window_referencia = window.open(link, configuracion_ventana);
  }

  postComments(){
    Swal.fire({
        title: 'Ingrese su comentario',
        input: 'textarea',
        inputPlaceholder: 'Escribe tu comentario aquí',
        inputAttributes: {
          'aria-label': 'Message'
        },
        showCancelButton: true,
        confirmButtonText: 'Enviar',
        cancelButtonText: 'Cancelar',
        allowOutsideClick: false,
        inputValidator: (value) => {
          if (!value) {
            return 'Debes ingresar un comentario';
          }
        }
      }).then((result) => {
        if (result.isConfirmed) {
          // Swal.fire({
          //   title: 'Comentario enviado',
          //   text: `Tu comentario es: ${result.value}`,
          //   icon: 'success'
          // });

          Swal.fire({
            title: 'Espere',
            text: 'Creando comentario',
            icon: 'info',
            allowOutsideClick: false
          });
          Swal.showLoading();

          var that = this;

          var datos= {
            object: 'facebook',
            message: result.value
          };

          //this.api_serv.getQuery(`meta_sandbox/pruebas/webhook/simulado?red_id=${ this.red.id }&comment_id=${ item.id }&message=${ result.value }`)
          this.api_serv.postQuery(`pruebas/webhook/simulado`,datos)
          .subscribe({
            next(data : any) {
              console.log(data);

              Swal.fire({
                title: 'Info',
                text: 'Comentario creado exitosamente',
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

  getInfoGoopy() {

    this.listado = [];

    Swal.fire({
      title: 'Espere',
      text: 'Consultando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var that = this;

    this.http.get(`https://api.goopy.app/pruebas/clientes/tulancingo`)
    //this.api_serv.getQuery(`marcas/${ this.user_id }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        let usuarios = data.usuarios;

        
        for (var i = 0; i < usuarios.length; ++i) {
          let esta = false;
          for (var j = 0; j < that.listado.length; ++j) {
            if(usuarios[i].telefono == that.listado[j].telefono){
              esta = true;
            }
          }
          if(!esta){
            that.listado.push(usuarios[i]);
          }
        }

        Swal.close ();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });
  }

  exportExcel(): void {

    let data_excel = [];

    for (var i = 0; i < this.listado.length; ++i) {
      let item = {
        TELEFONO: this.listado[i].telefono,
        NOMBRE: this.listado[i].nombre,
        EMAIL: this.listado[i].email, 
      };

      data_excel.push(item);
    }


    var hoy = new Date();
    var fecha = hoy.getDate() + '-' + ( hoy.getMonth() + 1 ) + '-' + hoy.getFullYear();
    var hora = hoy.getHours() + ':' + hoy.getMinutes() + ':' + hoy.getSeconds();
    var fechaYHora = fecha + ' ' + hora;
    //Obteniendo una variable con la máscara d-m-Y H:i:s

    const fileName = 'goopy.xlsx';

    //const fileName = 'archivo.xlsx';
    // const worksheet = XLSX.utils.json_to_sheet([
    //   { col1: 'dato1', col2: 'dato2', col3: 'dato3' },
    //   { col1: 'dato4', col2: 'dato5', col3: 'dato6' },
    //   { col1: 'dato7', col2: 'dato8', col3: 'dato9' }
    // ]);
    const worksheet = XLSX.utils.json_to_sheet(data_excel);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Hoja1');
    XLSX.writeFile(workbook, fileName);
  }


}
