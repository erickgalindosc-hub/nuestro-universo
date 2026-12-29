
"""Crea el usuario propietario y su espacio privado inicial."""

from getpass import getpass

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User
from app.models.space import Space
from app.models.space_member import SpaceMember


def main():
    print("\n🌌 CONFIGURACIÓN INICIAL - NUESTRO UNIVERSO\n")

    name = input("Nombre del propietario: ").strip()
    email = input("Correo electrónico: ").strip().lower()

    if not name or not email:
        print("Error: el nombre y el correo son obligatorios.")
        return

    password = getpass("Crea tu contraseña: ")
    confirmation = getpass("Confirma tu contraseña: ")

    if len(password) < 8:
        print("Error: la contraseña debe tener mínimo 8 caracteres.")
        return

    if password != confirmation:
        print("Error: las contraseñas no coinciden.")
        return

    db = SessionLocal()

    try:
        existing_user = db.query(User).filter(User.email == email).first()

        if existing_user:
            print("Ya existe un usuario con ese correo.")
            return

        existing_space = db.query(Space).first()

        if existing_space:
            print("Ya existe un espacio. No se creará otro automáticamente.")
            return

        user = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            is_active=True
        )

        db.add(user)
        db.flush()

        space = Space(
            name="Nuestro Universo",
            created_by_id=user.id
        )

        db.add(space)
        db.flush()

        membership = SpaceMember(
            space_id=space.id,
            user_id=user.id,
            role="owner"
        )

        db.add(membership)
        db.commit()

        print("\n✅ ¡Configuración completada!")
        print(f"Usuario: {user.email}")
        print(f"Espacio: {space.name}")
        print("Rol: propietario")

    except Exception as error:
        db.rollback()
        print(f"\n❌ No se pudo crear el usuario: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    main()
