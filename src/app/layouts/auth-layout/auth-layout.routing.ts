import { Routes } from '@angular/router';

import { LoginComponent } from '../../pages/login/login.component';
import { RegisterComponent } from '../../pages/register/register.component';
import { PagarReciboComponent } from '../../pages/pagar-recibo/pagar-recibo.component';
import { AvisoPrivacidadComponent } from '../../pages/aviso-privacidad/aviso-privacidad.component';
import { TerminosCondicionesComponent } from '../../pages/terminos-condiciones/terminos-condiciones.component';
import { PagarMarcaComponent } from '../../pages/pagar-marca/pagar-marca.component';
import { VincularRedesComponent } from '../../pages/vincular-redes/vincular-redes.component';
import { InventarioComponent } from '../../pages/inventario/inventario.component';
import { RespuestaAutoComponent } from '../../pages/respuesta-auto/respuesta-auto.component';
import { VincularClienteComponent } from '../../pages/vincular-cliente/vincular-cliente.component';
import { MarcosTestComponent } from '../../pages/marcos-test/marcos-test.component';

import { PagarBotComponent } from '../../pages/pagar-bot/pagar-bot.component';
import { CitasBotComponent } from '../../pages/citas-bot/citas-bot.component';
import { ProductosBotComponent } from '../../pages/productos-bot/productos-bot.component';
import { PedidosBotComponent } from '../../pages/pedidos-bot/pedidos-bot.component';
import { CotizacionesBotComponent } from '../../pages/cotizaciones-bot/cotizaciones-bot.component';
import { ConfigClienteBotComponent } from '../../pages/config-cliente-bot/config-cliente-bot.component';
import { CfdiConfigEmpresaBotComponent } from '../../pages/cfdi-config-empresa-bot/cfdi-config-empresa-bot.component';
import { CfdiFacturasBotComponent } from '../../pages/cfdi-facturas-bot/cfdi-facturas-bot.component';
import { CfdiStoreFacturaBotComponent } from '../../pages/cfdi-store-factura-bot/cfdi-store-factura-bot.component';
import { StoreCitaBotComponent } from '../../pages/store-cita-bot/store-cita-bot.component';

export const AuthLayoutRoutes: Routes = [
    { path: 'login',          component: LoginComponent },
    { path: 'register',       component: RegisterComponent },
    { path: 'pay/:id',        component: PagarReciboComponent },
    { path: 'aviso-privacidad',component: AvisoPrivacidadComponent },
    { path: 'terminos-condiciones',component: TerminosCondicionesComponent },
    { path: 'pagar-marca/:id',        component: PagarMarcaComponent },
    { path: 'vincularedes/:marca_id', component: VincularRedesComponent },
    { path: 'inventario',     component: InventarioComponent },
    { path: 'respuesta-auto',     component: RespuestaAutoComponent },
    { path: 'vincular-cliente/:cliente_id/:token',     component: VincularClienteComponent },
    { path: 'marcos-test',     component: MarcosTestComponent },
    { path: 'pagar-bot/:cliente_id',        component: PagarBotComponent },
    { path: 'citas-bot/:cliente_id/:token',   component: CitasBotComponent },
    { path: 'productos-bot/:cliente_id/:token',  component: ProductosBotComponent },
    { path: 'pedidos-bot/:cliente_id/:token',  component: PedidosBotComponent },
    { path: 'cotizaciones-bot/:cliente_id/:token',  component: CotizacionesBotComponent },
    { path: 'config-cliente-bot/:cliente_id/:token',  component: ConfigClienteBotComponent },
    { path: 'cfdi-config-empresa-bot/:cliente_id/:token',  component: CfdiConfigEmpresaBotComponent },
    { path: 'cfdi-facturas-bot/:cliente_id/:token',  component: CfdiFacturasBotComponent },
    { path: 'cfdi-store-factura-bot/:cliente_id/:token',  component: CfdiStoreFacturaBotComponent },
    { path: 'store-cita-bot/:cliente_id/:token',   component: StoreCitaBotComponent },
];
