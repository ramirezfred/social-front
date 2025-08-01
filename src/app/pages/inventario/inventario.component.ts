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

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-inventario',
  templateUrl: './inventario.component.html',
  styleUrls: ['./inventario.component.scss']
})
export class InventarioComponent implements OnInit, OnDestroy {

	private data:any;
	//public loading = false;
	submitted = false;

  recordarme = false;

  //Gradiente
  @ViewChild('gradiente') grad: ElementRef;
  color_a = "#dedede";
  color_b = "#4c7c94";

  elementos: ElementRef[] = [];

  divs = [1,2];

  fondoBase64 = "data:image/png;base64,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aHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iCiAgICB4bWxuczpHSU1QPSJodHRwOi8vd3d3LmdpbXAub3JnL3htcC8iCiAgICB4bWxuczp0aWZmPSJodHRwOi8vbnMuYWRvYmUuY29tL3RpZmYvMS4wLyIKICAgIHhtbG5zOnhtcD0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wLyIKICAgeG1wTU06RG9jdW1lbnRJRD0iZ2ltcDpkb2NpZDpnaW1wOmIxNDRlZmRkLWFmZGMtNGFlMS1iMjEzLTYwMzMwOGM2ZGM5ZiIKICAgeG1wTU06SW5zdGFuY2VJRD0ieG1wLmlpZDpjNGI5Y2NiNC1mNjEzLTRlYjQtYjY3ZS0xY2Y2OTEyODMzZjciCiAgIHhtcE1NOk9yaWdpbmFsRG9jdW1lbnRJRD0ieG1wLmRpZDo0OGI1OTUwMy1kZGZjLTQ1Y2YtYTJjNS1hMjI3NDgxNDQ2MTQiCiAgIGRjOkZvcm1hdD0iaW1hZ2UvcG5nIgogICBHSU1QOkFQST0iMi4wIgogICBHSU1QOlBsYXRmb3JtPSJNYWMgT1MiCiAgIEdJTVA6VGltZVN0YW1wPSIxNjQzMTI3NzMwNDUwNzE0IgogICBHSU1QOlZlcnNpb249IjIuMTAuMjQiCiAgIHRpZmY6T3JpZW50YXRpb249IjEiCiAgIHhtcDpDcmVhdG9yVG9vbD0iR0lNUCAyLjEwIj4KICAgPHhtcE1NOkhpc3Rvcnk+CiAgICA8cmRmOlNlcT4KICAgICA8cmRmOmxpCiAgICAgIHN0RXZ0OmFjdGlvbj0ic2F2ZWQiCiAgICAgIHN0RXZ0OmNoYW5nZWQ9Ii8iCiAgICAgIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6MTIxZGEyNDQtOGM2NC00MmY3LTg1Y2EtMjNhMTlhN2VjZDc4IgogICAgICBzdEV2dDpzb2Z0d2FyZUFnZW50PSJHaW1wIDIuMTAgKE1hYyBPUykiCiAgICAgIHN0RXZ0OndoZW49IjIwMjItMDEtMjVUMTc6MjI6MTArMDE6MDAiLz4KICAgIDwvcmRmOlNlcT4KICAgPC94bXBNTTpIaXN0b3J5PgogIDwvcmRmOkRlc2NyaXB0aW9uPgogPC9yZGY6UkRGPgo8L3g6eG1wbWV0YT4KICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgCiAgICAgICAgICAgICAgICAgICAgICAgICAgIAo8P3hwYWNrZXQgZW5kPSJ3Ij8+s4vwfAAAAAlwSFlzAAALEwAACxMBAJqcGAAAAAd0SU1FB+YBGRAWCvzTnCMAABWHSURBVHja7Z3pVxy30odVJfXMsO+bwYAXiJc4XpI3+f+/3dzrGNuM2Xezw8wwDLP0Iun9MLbj+PraGJhN/XvO8YkJYA7d9aiq1JKadvcPBABxhXEJAAQAAAIAAAEAgAAAQAAAIAAAEAAACAAABAAAAgAAAQCAAABAAAAgAAAQAAAIAAAEAAACAAABAIAAAEAAACAAABAAAAgAQDOgcAnqg7VWCEFEzExVhBDWfvjsh4+qGGM+fDGuGwRo4YiXUjKztaZcCYrFYr5QKBZLQRBGOtJa209fR0RCkBDM7Hky4SXa2tp6uju7OrpSqYRkqY3RWsOHWkA4G/Rmg15JyZKLpfLxyWk2mytVKtZaIiklfcoD378rREIIY4wxVpBIJRP9vb2jw0OdHe3aWMgAAZou7j1PGiOOjo/3Do/KZZ9ISCkvGe6XVEJba41Jet7Y6MjYyIhSMgxDmAABGlzkENH+4dH7vf0wDKWU9fnRxhjJfGtsdOLWGDNF2sADCFDP0Beep4rF0urGxkWxxNywyTRtTFsqOXPnTk9PdxRFuDUQoB6hf3x6urG5o02z1OLVRnrq9sT42Cg0gAC1Qil1eHyyubVtPszcNF1JRkJMjN+anBgPwwjdAQS4ydDPnZ0tr65rY5q977TWEs3cmRoZGgqRDSDANWGiSOv5xaVy2WdumUHVWquU+vnhT23JpLm5ySgIEKty33qet761fXB41MA29zoYYwf6ex/M3I+iCBOmEOBHrguR7wdvFxa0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";
  
  @ViewChild('div1', { static: false }) div1: ElementRef;
  @ViewChild('div2', { static: false }) div2: ElementRef;

  divss: ElementRef[];

  productos_ropa = [];
  productos_tecno = [];

  //@ViewChild('content_print') content_print : ElementRef;
  @ViewChild('content_print', { static: false }) content_print: ElementRef;

  @ViewChild('content') content: ElementRef;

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
    this.getData();
  }
  ngOnDestroy() {
  }

  ngAfterViewInit() {
    this.setGradiente(this.color_a, this.color_b);
    this.elementos.push(this.div1, this.div2);
    this.divss = [this.div1, this.div2];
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

  getData(){

    this.productos_ropa = [];
    this.productos_tecno = [];

    Swal.fire({
      title: 'Espere',
      text: 'Cargando',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();
  
    var datos = {};

    var that = this;

    this.http.get(`https://api.goopy.app/pruebas/ropa/inventario_pdf`)
    .subscribe({
      next(data : any) {
        console.log(data);
        that.productos_ropa = data.productos_ropa;
        // for (var i = 0; i < 5; ++i) {
        //   that.productos_ropa.push(data.productos_ropa[i]);
        // }

        that.productos_tecno = data.productos_tecno;
        Swal.close ();

      },
      error(msg) {
        console.log(msg);

        that.tratarError(msg);

      }
    });

  }

  generatePDF1() {
    const doc = new jsPDF();
    doc.text('Este es un ejemplo de documento PDF generado con jspdf', 10, 10);
    doc.save('ejemplo.pdf');
  }

  generatePDFX() {
    const doc = new jsPDF();
    
    // Capturar la imagen del div utilizando html2canvas
    const divToCapture = document.getElementById('miDiv');
    html2canvas(divToCapture).then((canvas) => {
      // Agregar la imagen capturada al PDF
      const imgData = canvas.toDataURL('image/png');
      doc.addImage(imgData, 'PNG', 0, 0, doc.internal.pageSize.width, doc.internal.pageSize.height);
      doc.addPage();
      // Guardar el PDF
      //doc.save('ejemplo.pdf');
    });

    const divToCapture2 = document.getElementById('miDiv');
    html2canvas(divToCapture2).then((canvas) => {
      // Agregar la imagen capturada al PDF
      const imgData = canvas.toDataURL('image/png');
      doc.addImage(imgData, 'PNG', 10, 10, 100, 100);
      doc.addPage();
      // Guardar el PDF
      doc.save('ejemplo.pdf');
    });
  }

  generatePDF2() {
    const pdf = new jsPDF('p', 'pt', 'letter');
    this.elementos.forEach((elemento) => {
      html2canvas(elemento.nativeElement).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, 0, pdf.internal.pageSize.width, pdf.internal.pageSize.height);
      });
    });
    pdf.save('miPDF.pdf');
  }

  /*async function  convertDivsToImages(divs) {
    const images = [];
    for (let i = 0; i < divs.length; i++) {
      const canvas = await html2canvas(divs[i]);
      images.push(canvas.toDataURL('image/png'));
    }
    return images;
  }

  function  generatePDFF(images) {
    const pdf = new jsPDF();
    for (let i = 0; i < images.length; i++) {
      pdf.addImage(images[i], 'PNG', 0, 0, pdf.internal.pageSize.width, pdf.internal.pageSize.height);
      if (i !== images.length - 1) {
        pdf.addPage();
      }
    }
    return pdf;
  }

  function  pdf(){
    const divs = document.querySelectorAll('.my-div');
    this.convertDivsToImages(divs)
      .then(images => this.generatePDF(images))
      .then(pdf => pdf.save('my-pdf.pdf'));
  }*/

  //generatePDFFromDivs(divs: NodeListOf<Element>, fileName: string): void {
  generatePDFFromDivs( ): void {

    //console.log('pdf');

    Swal.fire({
      title: 'Info',
      text: 'Generando PDF...',
      icon: 'info',
    });

    const divs = document.querySelectorAll('.my-div');

    const convertDivsToImages = async (divs) => {
      const images = [];
      for (let i = 0; i < divs.length; i++) {
        const canvas = await html2canvas(divs[i]);
        images.push(canvas.toDataURL('image/png'));
      }
      return images;
    };

    const generatePDF = (images) => {
      const pdf = new jsPDF();
      for (let i = 0; i < images.length; i++) {
        pdf.addImage(images[i], 'PNG', 0, 0, pdf.internal.pageSize.width, pdf.internal.pageSize.height);
        //pdf.addImage(images[i], 'PNG', 0, 0, 100, 100);        
        if (i !== images.length - 1) {
          pdf.addPage();
        }
      }
      return pdf;
    };

    convertDivsToImages(divs)
      .then(images => generatePDF(images))
      .then(pdf => pdf.save('my-pdf.pdf'));
  }

  generarPDF(){
    
  }

  OpenWindow = null;
  print(): void {
    let printContents;
    printContents = document.getElementById('print-section').innerHTML;
    //this.OpenWindow = window.open('', '_blank', 'width=300,height=300');
    this.OpenWindow = window.open();
    this.OpenWindow.document.write(`
      <html>
        <head>
          <link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/bootstrap/4.0.0-beta.2/css/bootstrap.min.css" integrity="sha384-PsH8R72JQ3SOdhVi3uxftmaW6Vc51MKb0q5P2rRUpPvrszuE4W1povHYgTpBfshb" crossorigin="anonymous">
          
          <style>
            @media print {
              @page { margin: 0; }
              body { margin: 0; }
              .col-sm-1, .col-sm-2, .col-sm-3, .col-sm-4, .col-sm-5, .col-sm-6, .col-sm-7, .col-sm-8, .col-sm-9, .col-sm-10, .col-sm-11, .col-sm-12 {
                    float: left;
               }
               .col-sm-12 {
                    width: 100%;
               }
               .col-sm-9 {
                    width: 75%;
               }
               .col-sm-3 {
                    width: 25%;
               }
               .new-portada {
                 width: 9in; height: 11.6in;
               }
               .new-page {
                 width: 8.5in; height: 11.6in; position: relative;
               }
               .pie-row {
                  position: absolute;
                  bottom: 0;
                  left: 0;
                  height:42px;
               }
            }
          </style>

        </head>

      <body > ${printContents} </body>
      </html>`
    );

    this.OpenWindow.focus(); // Enfoque la ventana recién abierta

    setTimeout(()=>{
      this.OpenWindow.print();
    },200);

  }

  generate_PDF() {
    const content = this.content.nativeElement;

    html2canvas(content).then(canvas => {
      // Crear un objeto jsPDF
      const pdf = new jsPDF('p', 'mm', 'a4');

      // Agregar la imagen capturada al PDF
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297);

      // Descargar el PDF
      pdf.save('archivo.pdf');
    });
  }

 

}
