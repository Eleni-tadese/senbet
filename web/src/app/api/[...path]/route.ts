// Every API address that is not built yet answers here with a clear "not found",
// so the screens show their normal error message instead of breaking.
// Real API routes are added next to this folder, one module at a time.
function notBuilt() {
  return Response.json({ detail: "This part of the API is not built yet." }, { status: 404 });
}

export { notBuilt as GET, notBuilt as POST, notBuilt as PUT, notBuilt as PATCH, notBuilt as DELETE };
