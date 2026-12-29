export type CrmClient = {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  age: number
  birthDate: string
  image: string
  address: {
    address: string
    city: string
  }
  company: {
    name: string
    title: string
  }
}
