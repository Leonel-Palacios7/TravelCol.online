import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth.decorators';
import { modulosActivos } from '../../common/modulos';
import { env } from '../../config/env';

/** Configuración pública: qué módulos están encendidos y los datos legales de la empresa. */
@ApiTags('Salud')
@Public()
@Controller('config')
export class ConfigController {
  @Get('publica')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOperation({ summary: 'Módulos activos y datos legales de la empresa (para pie de página y apps)' })
  publica() {
    const e = env();
    return {
      modulos: modulosActivos(),
      empresa: {
        razonSocial: e.EMPRESA_RAZON_SOCIAL || null,
        nit: e.EMPRESA_NIT || null,
        rnt: e.EMPRESA_RNT || null,
        direccion: e.EMPRESA_DIRECCION || null,
        correo: e.EMPRESA_CORREO || null,
        telefono: e.EMPRESA_TELEFONO || null,
      },
    };
  }
}
