import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No se envió ningún archivo' }, { status: 400 });
    }

    // Validar tipo de archivo
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Tipo de archivo no permitido' }, { status: 400 });
    }

    // Crear directorio si no existe
    await mkdir(UPLOAD_DIR, { recursive: true });

    // Nombre único
    const extension = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const nombreSinExt = file.name.replace(/\.[^/.]+$/, '');
    const nombreLimpio = nombreSinExt
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .slice(0, 40);
    const fileName = `${Date.now()}_${nombreLimpio}.${extension}`;

    // Guardar archivo
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(path.join(UPLOAD_DIR, fileName), buffer);

    // URL pública
    const forwardedHost = request.headers.get('x-forwarded-host');
    const host = forwardedHost || request.headers.get('host') || request.nextUrl.host;
    const protocol = request.headers.get('x-forwarded-proto') || 'https';
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `${protocol}://${host}`;
    const url = `${baseUrl}/uploads/${fileName}`;

    return NextResponse.json({ url, fileName });
  } catch (err: any) {
    console.error('Error en upload:', err);
    return NextResponse.json({ error: err.message || 'Error al subir archivo' }, { status: 500 });
  }
}
