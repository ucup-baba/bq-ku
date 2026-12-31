/** Tautan usulan yang sudah dibagikan ke pengurus tetap jalan dan membuka SOP-nya. */
export const GET = () => new Response(null, { status: 308, headers: { Location: '/sop-pendaftaran-bq' } });
