import { mount } from './host'
import { Provider, registry } from './primer'

mount('primer', registry, Provider)
