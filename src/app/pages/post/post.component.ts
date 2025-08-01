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

@Component({
  selector: 'app-post',
  templateUrl: './post.component.html',
  styleUrls: ['./post.component.scss']
})
export class PostComponent implements OnInit,  AfterViewInit {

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

  imagenes = [];
  imgPostBase64 = null;

  texto = '';
  generado = false;

  link_archivo = null;

  @ViewChild('canvas') canvas: ElementRef;

  resized = null;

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

      this.color_a = this.sesion_serv.getColorA();
      this.color_b = this.sesion_serv.getColorB();

     }

  ngOnInit() {
    this.user_email = this.sesion_serv.getUserEmail();
    this.user_id = this.sesion_serv.getUserId();
    this.user_telefono = this.sesion_serv.getUserTelefono();

    this.searchSubscription = this.search_serv.buscar$.subscribe( termino => {
      this.inputTermino = termino;
      //this.FilterByTermino();
      //console.log(termino);
    });
    
    //this.getLista();
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);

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
  }

  capturarFile(event): any {
    const archivoCapturado = event.target.files[0]
    this.extraerBase64(archivoCapturado).then((imagen: any) => {
      this.previsualizacion = imagen.base;
      this.imgPostBase64 = imagen.base;
      console.log(imagen);

    })
    this.archivos.push(archivoCapturado)
    // 
    // console.log(event.target.files);

    setTimeout(()=>{
      this.resizeImage();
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
    this.imagen = null;
    this.imgPostBase64 = null;
    this.texto = '';
    this.generado = false;
    this.link_archivo = null;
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
        formularioDeDatos.append('texto', this.texto);
        formularioDeDatos.append('user_id', this.user_id.toString());

        Swal.fire({
          title: 'Espere',
          text: 'Publicando...',
          icon: 'info',
          allowOutsideClick: false
        });
        Swal.showLoading();

        var that = this;
      
        this.api_serv.postQueryUpload('posts_p/crear/personal', formularioDeDatos)
        .subscribe({
          next(data : any) {
            console.log(data);
            that.generado = true;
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

  generarPost(): any {
    
    Swal.fire({
      title: 'Espere',
      text: 'Publicando...',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    var datos= {
      link_archivo: this.link_archivo,
      texto: this.texto,
      user_id: this.user_id.toString()
    };

    var that = this;

    console.log(datos);
  
    this.api_serv.postQuery('posts_p/crear/personal/vps', datos)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.generado = true;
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

  }

  resizeImage() {   

    // Crea un elemento canvas
    const canvasEl: HTMLCanvasElement = this.canvas.nativeElement;
    //const ctx = canvasEl.getContext('2d');

    const img = new Image();
    //img1.crossOrigin = 'Anonymous';
    //img1.crossOrigin = '';

    img.src = this.imgPostBase64;
    img.onload = () => {

      // Obtiene el ancho y alto de la imagen original
      var currentWidth = img.width;
      var currentHeight = img.height;

      // Comprobar si la imagen ya es cuadrada
      const isSquare = currentWidth === currentHeight;

      // Calcular el nuevo ancho y alto de la imagen
      let newWidth, newHeight;
      if (!isSquare) {
        if (currentWidth > currentHeight) {
          newWidth = 640;
          newHeight = Math.round(currentHeight * (newWidth / currentWidth));
        } else {
          newHeight = 640;
          newWidth = Math.round(currentWidth * (newHeight / currentHeight));
        }
      } else {
        newWidth = newHeight = Math.min(currentWidth, 640);
      }

      
      if (!isSquare) {

        // Asigna el nuevo ancho y alto al canvas
        canvasEl.width = 640;
        canvasEl.height = 640;

        // Dibujar la imagen en el canvas
        var ctx = canvasEl.getContext("2d");

        const x = (640 - newWidth) / 2; // centra la imagen horizontalmente
        const y = (640 - newHeight) / 2; // centra la imagen verticalmente
        ctx.drawImage(img, x, y, newWidth, newHeight);
      } else {

        // Asigna el nuevo ancho y alto al canvas
        canvasEl.width = currentWidth;
        canvasEl.height = currentHeight;

        // Dibujar la imagen en el canvas
        var ctx = canvasEl.getContext("2d");
        
        ctx.drawImage(img, 0, 0, currentWidth, currentHeight);
      }

      // Obtiene la imagen redimensionada en formato base64
      var resizedImg = canvasEl.toDataURL("image/jpeg", 0.7);

      // Retorna la imagen redimensionada
      //return resizedImg;
      this.resized = resizedImg;
      //console.log(this.resized);
      this.subirArchivoResize();
  
      
    };
  }

  fixBinary (bin) {
    var length = bin.length;
    var buf = new ArrayBuffer(length);
    var arr = new Uint8Array(buf);
    for (var i = 0; i < length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return buf;
  }

  subirArchivoResize(): any {

    const httpOptions = {
      headers: new HttpHeaders({
        //'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Accept': 'application/json, text/plain',
        'enctype': 'multipart/form-data'
      })
      };

    this.link_archivo = null;

    try {

      var jpg = this.resized.split(',')[1];
      var binary = this.fixBinary(window.atob(jpg));// <-- Usamos la fn "fixBinary"
      var the_file = new Blob([binary], {type: 'image/jpeg'});// <-- Sacamos el encode
      var imagen_firma = new File([the_file], 'imagen_firma.jpeg', { type: 'image/jpeg' });

      const formularioDeDatos = new FormData();
      formularioDeDatos.append('archivo', imagen_firma); 
      formularioDeDatos.append('carpeta', 'post_personales');

      Swal.fire({
        title: 'Espere',
        text: 'Cargando imagen...',
        icon: 'info',
        allowOutsideClick: false
      });
      Swal.showLoading();

      var that = this;

      this.http.post('https://apisocial.internow.com.mx/api/posts/new_link/imagen', formularioDeDatos, httpOptions)
      .subscribe({
        next(data : any) {
          console.log(data);
          Swal.close ();
          that.link_archivo = data.url;
        },
        error(msg) {
          console.log(msg);
          that.tratarError(msg);
        }
      });    

    } catch (e) {
      console.log('ERROR', e);
      Swal.fire({
        title: 'Warning',
        text: 'Imagen inválida',
        icon: 'warning'
      });
    }
  }

}
