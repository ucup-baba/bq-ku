import { NextResponse } from 'next/server';
import { env } from '@/lib/env';

/** Alamat pendek untuk brosur dan spanduk. Formulirnya ada di domain dasbor, jadi pengalihannya tidak permanen. */
export function GET() {
  return NextResponse.redirect(`${env.APP_URL}/pendaftaranbq`, 307);
}
