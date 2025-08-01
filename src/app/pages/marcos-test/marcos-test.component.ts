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

@Component({
  selector: 'app-marcos-test',
  templateUrl: './marcos-test.component.html',
  styleUrls: ['./marcos-test.component.scss']
})
export class MarcosTestComponent implements OnInit, OnDestroy {

	private data:any;
	public loading = false;
	submitted = false;

  recordarme = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  //-----------------
  //cliente
  telefono : any = null;
  email : any = null;
  //marca
  marca : any = null;
  costo_marca : any = null;
  estado : any = null;
  servicios = [];
  existe = false;
  //-----------------

  obj_marca = null;

  token_internow = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczpcL1wvYXBpc29jaWFsLmludGVybm93LmNvbS5teFwvYXBpXC9hdXRoXC9sb2dpblwvd2ViIiwiaWF0IjoxNjgyMDIzMzAwLCJleHAiOjE2ODIwNDEzMDAsIm5iZiI6MTY4MjAyMzMwMCwianRpIjoiQzN0SkpjenpOU3ZJNDBnUCIsInN1YiI6MTQsInBydiI6IjIzYmQ1Yzg5NDlmNjAwYWRiMzllNzAxYzQwMDg3MmRiN2E1OTc2ZjcifQ.8nRjNnwSTPnL6H1Gl8n0d-TBYSywcCKFjraSI5ndsPM";

  @ViewChild('canvas') canvas: ElementRef;

  imgPostBase64 = null;

  //marcoUrl = 'https://apisocial.internow.com.mx/api/marcos_base/allow_origin/06.08.23.16.01.56.png';
  //marcoUrl = 'https://apisocial.internow.com.mx/images_uploads/frames/04.29.23.17.20.48.png';

  //logoUrl = 'https://apisocial.internow.com.mx/api/marcas/allow_origin/06.08.23.16.40.05.png';

  //pexelsUrl = 'https://images.pexels.com/photos/13791399/pexels-photo-13791399.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1080';
  pexelsUrl = 'https://images.pexels.com/photos/207580/pexels-photo-207580.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1080&w=1080';

  marca_id : any = 'eyJpdiI6IlpVVkFYckFGbFpZRXN2eWlXcWg2d2c9PSIsInZhbHVlIjoiZ2t2ejVNVGNYc05WRUQrZVdnYVIrUT09IiwibWFjIjoiYzA3M2JkNDkwZmU0ZDZhMmMxMWE5M2FlZGJjNDY3OGZmZDhiMjIyMDFiYWY5MDAyY2JjMTQ1NGU5MDJiNTc4OCIsInRhZyI6IiJ9';

  marcoUrl = '';
  logoUrl = '';
  //pexelsUrl = '';

  page_facebook = '';
  page_instagram = '';

  count_marcos_marca = 0;
  marcos = [];
  marcosBase64 = [];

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
    )
  {

    

  }

  ngOnInit() {
    //this.setCanvas();
    if(this.marca_id){
      this.getMarca(this.marca_id);
    }

  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
    //this.setCanvas();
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

  getMarca(marca_id){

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

    this.api_serv.getQuery(`marcas/mi_marca/${ marca_id }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        Swal.close ();

        that.email = data.marca.user.email;
        that.telefono = data.marca.user.telefono;

        that.marca = data.marca.nombre;
        that.servicios = data.marca.servicios;

        that.existe = true;

        that.obj_marca = data.marca;

        that.getImgPexels(that.obj_marca.servicios[0]);
        that.getCountMarcosMarca(that.obj_marca.id);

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
    this.email =  null;

    //marca
    this.marca =  null;
    this.costo_marca =  null;
    this.estado =  null;
    this.servicios = [];

    this.obj_marca = null;
  }

  getCountMarcosMarca(marca_id): void {
  
    this.count_marcos_marca = 0;
    var that = this;

    this.api_serv.getQuery(`marcos/marca/${marca_id}/contador?token=${ this.token_internow }`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.count_marcos_marca = data.contador; 

      },
      error(msg) {
        console.log(msg);
        that.tratarError(msg);
      }
    });
    

  }

  getImgPexels(servicio){

    let query = servicio.toLowerCase();
    this.pexelsUrl = '';
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`pexels/imagenes/marco?per_page=1&query=${ query }`)
    .subscribe({
      next(data : any) {
        console.log(data);

        let photos = data.pexels.photos;

        if(photos.length == 3){
          that.pexelsUrl = photos[2].src;
        }else{
          that.pexelsUrl = photos[0].src;
        }
        
        that.getMarcosBase();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  getMarcosBase(){

    this.marcos = [];
    this.marcosBase64 = [];
  
    var datos = {};

    var that = this;

    this.api_serv.getQuery(`marcos_base`)
    .subscribe({
      next(data : any) {
        console.log(data);

        that.marcos = data.marcos;

        if(that.marcos.length > 0){
          that.setCanvas(that.marcos[0]);
        }else{
          Swal.fire({
            title: 'Warning',
            text: 'Sin marcos base.',
            icon: 'warning'
          });
        }

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  

  setCanvas1() {

    const canvasEl: HTMLCanvasElement = this.canvas.nativeElement;
    const ctx = canvasEl.getContext('2d');

    const img1 = new Image();
    img1.crossOrigin = 'Anonymous';

    img1.src = this.marcoUrl;
    img1.onload = () => {

      canvasEl.width = img1.width;
      canvasEl.height = img1.height;

      ctx.drawImage(img1, 0, 0);

      // Obtener los datos de píxeles de la imagen
      const imageData = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height);
      const pixels = imageData.data;

      // // Modificar los colores de los píxeles
      // for (let i = 0; i < pixels.length; i += 4) {
      //   // Modificar los componentes rojo, verde y azul (RGB) de cada píxel
      //   pixels[i] = 255 - pixels[i]; // componente rojo
      //   pixels[i + 1] = 255 - pixels[i + 1]; // componente verde
      //   pixels[i + 2] = 255 - pixels[i + 2]; // componente azul
      //   // Los componentes alfa (transparencia) se mantienen sin cambios (pixels[i + 3])
      // }

      // // Establecer los datos de píxeles modificados en el canvas
      // ctx.putImageData(imageData, 0, 0);

      //-------------------------------------

      // // Crear un objeto Set para almacenar los colores únicos
      // const uniqueColors = new Set();

      // // Recorrer los píxeles y agregar los colores únicos al Set
      // for (let i = 0; i < pixels.length; i += 4) {
      //   const r = pixels[i];
      //   const g = pixels[i + 1];
      //   const b = pixels[i + 2];
      //   const color = `${r},${g},${b}`;
      //   uniqueColors.add(color);
      // }

      // // Obtener la cantidad de colores únicos
      // const numUniqueColors = uniqueColors.size;

      // console.log(`La imagen original tiene ${numUniqueColors} colores únicos.`);

      //-------------------------------------

      // // Recorrer los píxeles y reemplazar los colores por otros aleatorios
      // for (let i = 0; i < pixels.length; i += 4) {
      //   // Generar un color hexadecimal aleatorio
      //   const randomColor = this.getRandomHexColor();

      //   // Convertir el color hexadecimal a componentes RGBA
      //   const { r, g, b } = this.hexToRGBA(randomColor);

      //   // Asignar los nuevos componentes de color a los píxeles
      //   pixels[i] = r; // componente rojo
      //   pixels[i + 1] = g; // componente verde
      //   pixels[i + 2] = b; // componente azul
      // }

      // // Establecer los datos de píxeles modificados en el canvas
      // ctx.putImageData(imageData, 0, 0);

      // Iterar a través de los píxeles para detectar el color X
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];

        // Rojo  (255,0,0)  #FF0000
        // Verde  (0,255,0)  #00FF00
        // Azul  (0,0,255)  #0000FF

        // Comprobar si el píxel es X
        if (
          (red === 255 && green === 42 && blue === 42) ||
          (red === 255 && green === 49 && blue === 49) ||
          (red === 255 && green === 33 && blue === 33) ||
          (red === 255 && green === 44 && blue === 44) 
          ) {
          // El píxel es X
          //console.log('Se encontró un píxel rojo en la posición', i / 4);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = 0; // componente rojo
            pixels[i + 1] = 92; // componente verde
            pixels[i + 2] = 75; // componente azul
        }
      }

      // Establecer los datos de píxeles modificados en el canvas
      ctx.putImageData(imageData, 0, 0);

      // Insertar otra imagen en forma circular en las coordenadas deseadas
      const img2 = new Image();
      img2.crossOrigin = 'Anonymous';
      img2.src = this.logoUrl;
      img2.onload = () => {
        const x = 140; // Coordenada x donde se colocará la imagen circular
        const y = 120; // Coordenada y donde se colocará la imagen circular
        const radius = 100; // Radio del círculo donde se recortará la imagen
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
        ctx.clip(); // Recortar el contexto del canvas en forma circular

        ctx.drawImage(img2, x - radius, y - radius, radius * 2, radius * 2); // Dibujar la imagen circular en el contexto

        // Restaurar el recorte anterior
        ctx.restore();

        // Insertar otra imagen en forma circular en las coordenadas deseadas
        const img3 = new Image();
        img3.crossOrigin = 'Anonymous';
        img3.src = this.pexelsUrl;
        img3.onload = () => {
          const x = 158; // Coordenada x donde se colocará la imagen circular
          const y = 934; // Coordenada y donde se colocará la imagen circular
          const radius = 100; // Radio del círculo donde se recortará la imagen
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
          ctx.clip(); // Recortar el contexto del canvas en forma circular

          ctx.drawImage(img3, x - radius, y - radius, radius * 2, radius * 2); // Dibujar la imagen circular en el contexto

          // Convertir el canvas en una imagen y mostrarla en la página
          var img = canvasEl.toDataURL("image/png");
          this.imgPostBase64 = img;
        };

      };

      // // Convertir el canvas en una imagen y mostrarla en la página
      // var img = canvasEl.toDataURL("image/png");
      // //var img = canvasEl.toDataURL("image/jpeg");
      // this.imgPostBase64 = img;

    };
  }

  setCanvas2() {
    const canvasEl: HTMLCanvasElement = this.canvas.nativeElement;
    const ctx = canvasEl.getContext('2d');

    const img1 = new Image();
    img1.crossOrigin = 'Anonymous';

    img1.src = this.marcoUrl;
    img1.onload = () => {

      canvasEl.width = img1.width;
      canvasEl.height = img1.height;

      ctx.drawImage(img1, 0, 0);

      // Obtener los datos de píxeles de la imagen
      const imageData = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height);
      const pixels = imageData.data;

      // Iterar a través de los píxeles para detectar el color X
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];

        // Rojo  (255,0,0)  #FF0000
        // Verde  (0,255,0)  #00FF00
        // Azul  (0,0,255)  #0000FF

        // Comprobar si el píxel es X
        if (
          (red === 255 && green === 42 && blue === 42) ||
          (red === 255 && green === 49 && blue === 49) ||
          (red === 255 && green === 33 && blue === 33) ||
          (red === 255 && green === 44 && blue === 44) 
          ) {
          // El píxel es X
          //console.log('Se encontró un píxel rojo en la posición', i / 4);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = 0; // componente rojo
            pixels[i + 1] = 92; // componente verde
            pixels[i + 2] = 75; // componente azul
        }
      }

      // Establecer los datos de píxeles modificados en el canvas
      ctx.putImageData(imageData, 0, 0);

      const drawCircularImage = (image: HTMLImageElement, x: number, y: number, radius: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
        ctx.restore();
      };

      const drawText = (font_px: number, font_color: string, text: string, x: number, y: number) => {
        ctx.font = font_px+'px Arial';
        ctx.fillStyle = font_color;
        ctx.textAlign = 'left';
        ctx.fillText(text, x, y);
      };

      const img2 = new Image();
      img2.crossOrigin = 'Anonymous';
      img2.src = this.logoUrl;
      img2.onload = () => {
        const x2 = 140;
        const y2 = 120;
        const radius2 = 100;
        drawCircularImage(img2, x2, y2, radius2);

        const img3 = new Image();
        img3.crossOrigin = 'Anonymous';
        img3.src = this.pexelsUrl;
        img3.onload = () => {
          const x3 = 158;
          const y3 = 934;
          const radius3 = 100;
          drawCircularImage(img3, x3, y3, radius3);

          //drawText(30, 'black', 'Marca', 410, 50);
          drawText(30, 'white', 'Marca', 410, 55);
          drawText(16, 'white', 'Facebook: Facebook', 680, 1030);
          drawText(16, 'white', 'Teléfono: +521 5477845514', 680, 1060);

          // Convertir el canvas en una imagen y mostrarla en la página
          const img = canvasEl.toDataURL("image/png");
          this.imgPostBase64 = img;
        };
      };
    };
  }

  setCanvas(marco){
    const canvasEl: HTMLCanvasElement = this.canvas.nativeElement;
    const ctx = canvasEl.getContext('2d');

    const img_base = new Image();
    img_base.crossOrigin = 'Anonymous';

    img_base.src = marco.url_allow_origin;
    img_base.onload = () => {

      canvasEl.width = img_base.width;
      canvasEl.height = img_base.height;

      ctx.drawImage(img_base, 0, 0);

      // Obtener los datos de píxeles de la imagen
      const imageData = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height);
      const pixels = imageData.data;

      // Iterar a través de los píxeles para detectar el color X
      for (let i = 0; i < pixels.length; i += 4) {
        const red = pixels[i];
        const green = pixels[i + 1];
        const blue = pixels[i + 2];

        // Rojo  (255,0,0)  #FF0000
        // Verde  (0,255,0)  #00FF00
        // Azul  (0,0,255)  #0000FF

        // Comprobar si el píxel es Rojo
        if ((red === 255 && green === 21 && blue === 21)) {
          
            // Convertir el color hexadecimal a componentes RGBA
            const { r, g, b } = this.hexToRGBA(this.obj_marca.color_a);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = r; // componente rojo
            pixels[i + 1] = g; // componente verde
            pixels[i + 2] = b; // componente azul
        }

        // Comprobar si el píxel es Verde
        if ((red === 0 && green === 255 && blue === 0)) {
          
            // Convertir el color hexadecimal a componentes RGBA
            const { r, g, b } = this.hexToRGBA(this.obj_marca.color_b);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = r; // componente rojo
            pixels[i + 1] = g; // componente verde
            pixels[i + 2] = b; // componente azul
        }

        // Comprobar si el píxel es Azul
        if ((red === 0 && green === 0 && blue === 255)) {
          
            // Convertir el color hexadecimal a componentes RGBA
            const { r, g, b } = this.hexToRGBA(this.obj_marca.color_c);

            // Asignar los nuevos componentes de color a los píxeles
            pixels[i] = r; // componente rojo
            pixels[i + 1] = g; // componente verde
            pixels[i + 2] = b; // componente azul
        }

      }

      // Establecer los datos de píxeles modificados en el canvas
      ctx.putImageData(imageData, 0, 0);

      const drawCircularImage = (image: HTMLImageElement, x: number, y: number, radius: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
        ctx.restore();
      };

      const drawText = (px: number, font: string, color: string, aling : any, text: string, x: number, y: number) => {
        ctx.font = px+'px '+font;
        ctx.fillStyle = color;
        ctx.textAlign = aling;
        ctx.fillText(text, x, y);
      };

      const img1 = new Image();
      img1.crossOrigin = 'Anonymous';
      img1.src = this.obj_marca.logo_allow_origin;
      img1.onload = () => {
        const x1 = marco.img1_x;
        const y1 = marco.img1_y;
        const radius1 = marco.img1_radius;

        if(marco.img1_tipo == 1){
          drawCircularImage(img1, x1, y1, radius1);
        }
        
        const img2 = new Image();
        img2.crossOrigin = 'Anonymous';
        img2.src = this.pexelsUrl;
        img2.onload = () => {
          const x2 = marco.img2_x;
          const y2 = marco.img2_y;
          const radius2 = marco.img2_radius;

          if(marco.img2_tipo == 1){
            drawCircularImage(img2, x2, y2, radius2);
          }

          drawText(marco.text1_px, marco.text1_font, marco.text1_color, marco.text1_aling, this.obj_marca.nombre, marco.text1_x, marco.text1_y);
          drawText(marco.text2_px, marco.text2_font, marco.text2_color, marco.text2_aling, 'Facebook: '+this.page_facebook, marco.text2_x, marco.text2_y);
          drawText(marco.text3_px, marco.text3_font, marco.text3_color, marco.text3_aling, 'Teléfono: +521 '+this.obj_marca.user.telefono, marco.text3_x, marco.text3_y);

          // Convertir el canvas en una imagen y mostrarla en la página
          const imgBase64 = canvasEl.toDataURL("image/png");
          //this.imgPostBase64 = img;
          this.marcosBase64.push(imgBase64);
        };
      };
    };
  }

  // Función para generar un color hexadecimal aleatorio
  getRandomHexColor() {
    return '#' + Math.floor(Math.random() * 16777215).toString(16);
  }

  // Función para convertir un color hexadecimal a componentes RGBA
  hexToRGBA(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return { r, g, b };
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

  subirArchivo(imgPostBase64){

    this.loading = true;

    var png = imgPostBase64.split(',')[1];
    var binary = this.fixBinary(window.atob(png));// <-- Usamos la fn "fixBinary"
    var the_file = new Blob([binary], {type: 'image/png'});// <-- Sacamos el encode
    var imagen_firma = new File([the_file], 'imagen_firma.jpeg', { type: 'image/png' });

    //Crear el objeto FormData y agregar la imagen 
    const formData = new FormData();
    formData.append('archivo', imagen_firma);
    formData.append('brand_id', this.obj_marca.id);
    formData.append('token', this.token_internow);

    var that = this;

    this.api_serv.postQueryUpload('marcos', formData)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.loading = false;
      },
      error(msg) {
        console.log(msg);
        that.loading = false;
        that.tratarError(msg);
      }
    });

  }

  cargarMarcos(){

    if(this.count_marcos_marca == 0){
      console.log('Cargando marcos...');
      for (var i = 0; i < this.marcosBase64.length; ++i) {
        this.subirArchivo(this.marcosBase64[i]);
      }
    }else{
      console.log('La marca ya tiene marcos');
    }

  }

}
