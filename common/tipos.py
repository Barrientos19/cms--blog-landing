"""Tipos compartidos por los esquemas de ambas APIs."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator
from pydantic_core import PydanticCustomError

# Un contenido en borrador no sale en la exportación para el sitio público.
Estado = Literal["borrador", "publicado"]


class Base(BaseModel):
    """Base de los esquemas de entrada.

    - Recorta espacios en los textos.
    - Un *borrador* puede guardarse incompleto (así el CMS autoguarda lo que se va
      escribiendo). Los textos obligatorios solo se exigen cuando el estado es
      «publicado». Por eso `estado` debe declararse como PRIMER campo del esquema.
    """

    model_config = ConfigDict(str_strip_whitespace=True)

    @field_validator("*")
    @classmethod
    def _obligatorio_al_publicar(cls, valor, info):
        if (
            info.field_name != "estado"
            and info.data.get("estado") == "publicado"
            and cls.model_fields[info.field_name].is_required()
            and isinstance(valor, str)
            and not valor
        ):
            raise PydanticCustomError("obligatorio", "Campo obligatorio para publicar")
        return valor
