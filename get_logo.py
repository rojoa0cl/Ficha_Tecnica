import base64

img_path = r'W:\control\logo_camiplas.png'
with open(img_path, 'rb') as f:
    data = f.read()
    b64_data = base64.b64encode(data).decode('utf-8')
    with open('W:/Ficha_Tecnica/logo_base64.txt', 'w') as out:
        out.write(b64_data)
print("DONE")
