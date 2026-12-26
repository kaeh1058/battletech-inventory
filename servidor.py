
# SERVIDOR LOCAL BATTLETECH INVENTORY

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import re
import base64

CARPETA_IMAGES = Path("images")
CARPETA_IMAGES.mkdir(exist_ok=True)


class ServidorBattleTech(SimpleHTTPRequestHandler):

    # ENVIAR RESPUESTAS JSON
    def responder_json(self, datos, codigo=200):
        respuesta = json.dumps(datos).encode("utf-8")

        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(respuesta)))
        self.end_headers()
        self.wfile.write(respuesta)

    # COMPROBAR SI YA EXISTE UNA FOTOGRAFÍA
    def do_GET(self):

        if self.path.startswith("/comprobar-imagen"):

            from urllib.parse import urlparse, parse_qs

            parametros = parse_qs(urlparse(self.path).query)
            nombre = parametros.get("nombre", [""])[0]
            nombre = Path(nombre).name

            existe = (CARPETA_IMAGES / nombre).is_file()

            self.responder_json({"existe": existe})
            return

        super().do_GET()

    # SUBIR O ELIMINAR FOTOGRAFÍAS
    def do_POST(self):

        if self.path not in ("/subir-imagen", "/eliminar-imagen"):
            self.send_error(404)
            return

        try:
            longitud = int(self.headers.get("Content-Length", 0))

            if longitud <= 0 or longitud > 3 * 1024 * 1024:
                self.send_error(413, "Tamaño no permitido")
                return

            datos = json.loads(self.rfile.read(longitud))

            nombre = datos.get("nombre", "")

            # VALIDAR EL NOMBRE DEL ARCHIVO
            if (
                not isinstance(nombre, str)
                or not nombre
                or not re.fullmatch(r"[a-zA-Z0-9._-]+", nombre)
                or nombre in (".", "..")
                or Path(nombre).suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp")
            ):
                self.send_error(400, "Nombre o formato no permitido")
                return

            destino = CARPETA_IMAGES / nombre

            # ELIMINAR FOTOGRAFÍA
            if self.path == "/eliminar-imagen":

                if nombre == "imagen-predeterminada.webp":
                    self.send_error(400, "No se puede eliminar la imagen predeterminada")
                    return

                # Si ya no existe, consideramos la operación correcta.
                if destino.exists():
                    destino.unlink()
                    print(f"Fotografía eliminada: {nombre}")
                else:
                    print(f"La fotografía ya no existía: {nombre}")

                self.responder_json({"eliminada": True})
                return

            # SUBIR FOTOGRAFÍA
            contenido = datos.get("contenido")

            if not isinstance(contenido, str):
                self.send_error(400, "Contenido de imagen no válido")
                return

            imagen = base64.b64decode(contenido, validate=True)

            if destino.exists():
                self.send_error(409, "El archivo ya existe")
                return

            destino.write_bytes(imagen)

            print(f"Fotografía subida: {nombre}")

            self.responder_json({"ruta": f"images/{nombre}"})

        except Exception as error:
            print("Error en el servidor:", error)
            self.send_error(400, "No se pudo procesar la solicitud")


print("BattleTech Inventory funcionando en http://localhost:8000")

servidor = ThreadingHTTPServer(("localhost", 8000), ServidorBattleTech)
servidor.serve_forever()
