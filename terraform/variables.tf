variable "region" {
  type    = string
  default = "ap-south-1"
}

variable "cluster_name" {
  type    = string
  default = "gitops-eks"
}

variable "kubernetes_version" {
  description = "Pick a version that is in EKS standard support"
  type        = string
  default     = "1.34"
}

variable "node_instance_type" {
  type    = string
  default = "t3.medium"
}
