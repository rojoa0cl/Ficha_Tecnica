# Sistema de Fichas Técnicas - Camiplas

Sistema para la gestión y descarga de fichas técnicas de productos de Camiplas. Permite buscar productos por nombre o categoría, visualizar los detalles técnicos y generar archivos PDF con marca de agua.

## Características

-   **Buscador Inteligente**: Filtrado por producto, código o categoría.
-   **Generación de PDF**: Creación dinámica de fichas técnicas en formato PDF con marca de agua de Camiplas.
-   **Base de Datos JSON**: Los datos técnicos se almacenan de forma local en archivos JSON (`data/products.json`).
-   **Integración con Excel**: Carga y edición de productos desde archivos Excel (`productos/productos.xlsx`).
-   **Panel de Administración**: Interfaz para editar y subir imágenes de nuevos productos (`index.html`).

## Estructura del Proyecto

-   `index.html`: Panel de administración para cargar e editar productos.
-   `user.html`: Vista para usuarios finales (busqueda y descarga de fichas).
-   `products_api.php`: API para operaciones CRUD sobre los datos (JSON).
-   `api_read_excel.php`: Lector de archivos Excel mediante `PhpSpreadsheet`.
-   `data/`: Directorio que contiene el "respaldo" o base de datos en formato JSON.
-   `img/productos/`: Carpeta para el almacenamiento de imágenes de productos.

## Tecnologías Utilizadas

-   **Frontend**: HTML5, CSS3 (Vanilla), JavaScript.
-   **Backend**: PHP.
-   **Librerías**: `html2pdf` para generación de PDFs.

## Instalación

1.  Clonar este repositorio.
2.  Desplegar en un servidor con soporte PHP (e.g. XAMPP, Apache).
3.  Asegurar que la carpeta `data/` y `img/productos/` tengan permisos de escritura.

---
**Desarrollado para Camiplas SpA.**
